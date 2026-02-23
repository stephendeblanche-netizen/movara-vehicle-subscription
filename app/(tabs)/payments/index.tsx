import { ScreenContainer } from "@/components/screen-container";
import { MovaraHeader } from "@/components/movara-header";
import { useAuth } from "@/hooks/use-auth";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { router } from "expo-router";
import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
  StyleSheet,
} from "react-native";

const STATUS_STYLE: Record<string, { label: string; bg: string; fg: string }> = {
  paid: { label: "Paid", bg: "#4ADE8020", fg: "#4ADE80" },
  pending: { label: "Due", bg: "#C9A84C20", fg: "#C9A84C" },
  overdue: { label: "Overdue", bg: "#F8717120", fg: "#F87171" },
};

export default function PaymentsScreen() {
  const colors = useColors();
  const { isAuthenticated, loading: authLoading, refresh } = useAuth();
  const paymentsQuery = trpc.payments.list.useQuery(undefined, { enabled: isAuthenticated });
  const subQuery = trpc.subscriptions.getActive.useQuery(undefined, { enabled: isAuthenticated });

  const payments = paymentsQuery.data ?? [];
  const sub = subQuery.data;

  const onRefresh = useCallback(() => {
    paymentsQuery.refetch();
    subQuery.refetch();
  }, [paymentsQuery, subQuery]);

  if (authLoading) {
    return (
      <ScreenContainer className="p-6">
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </ScreenContainer>
    );
  }

  const [signingIn, setSigningIn] = useState(false);
  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    try {
      const result = await Api.guestLogin();
      if (result) {
        await Auth.setSessionToken(result.sessionToken);
        if (result.user) {
          await Auth.setUserInfo({
            id: result.user.id, openId: result.user.openId, name: result.user.name,
            email: result.user.email, loginMethod: result.user.loginMethod,
            lastSignedIn: new Date(result.user.lastSignedIn || Date.now()),
          });
        }
        refresh();
      } else { setSigningIn(false); }
    } catch { setSigningIn(false); }
  }, [refresh]);

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="p-6">
        <View style={styles.center}>
          <IconSymbol name="creditcard.fill" size={48} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sign in to view payments</Text>
          <Pressable
            onPress={handleSignIn}
            disabled={signingIn}
            style={({ pressed }) => [styles.ctaBtn, { backgroundColor: colors.accent }, pressed && { opacity: 0.9 }, signingIn && { opacity: 0.6 }]}
          >
            {signingIn ? <ActivityIndicator color="#1B2444" /> : <Text style={styles.ctaBtnText}>Get Started</Text>}
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  const totalPaid = payments.filter((p: any) => p.status === "paid").reduce((sum: number, p: any) => sum + Number(p.amount), 0);
  const totalDue = payments.filter((p: any) => p.status !== "paid").reduce((sum: number, p: any) => sum + Number(p.amount), 0);

  const sections = [
    { key: "header", type: "header" as const },
    ...(sub ? [{ key: "summary", type: "summary" as const }] : []),
    ...payments.map((p: any) => ({ key: `payment-${p.id}`, type: "payment" as const, data: p })),
    ...(payments.length === 0 ? [{ key: "empty", type: "empty" as const }] : []),
  ];

  return (
    <ScreenContainer>
      <FlatList
        data={sections}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={paymentsQuery.isFetching} onRefresh={onRefresh} tintColor={colors.accent} />}
        renderItem={({ item }) => {
          if (item.type === "header") {
            return (
              <View>
                <MovaraHeader compact />
                <Text style={[styles.pageTitle, { color: colors.foreground }]}>Payments</Text>
              </View>
            );
          }

          if (item.type === "summary") {
            return (
              <View style={styles.summaryRow}>
                <View style={[styles.summaryCard, { backgroundColor: colors.success + "12", borderColor: colors.success + "30" }]}>
                  <Text style={[styles.summaryLabel, { color: colors.success }]}>Total Paid</Text>
                  <Text style={[styles.summaryAmount, { color: colors.success }]}>R{totalPaid.toLocaleString()}</Text>
                </View>
                <View style={[styles.summaryCard, { backgroundColor: colors.warning + "12", borderColor: colors.warning + "30" }]}>
                  <Text style={[styles.summaryLabel, { color: colors.warning }]}>Outstanding</Text>
                  <Text style={[styles.summaryAmount, { color: colors.warning }]}>R{totalDue.toLocaleString()}</Text>
                </View>
              </View>
            );
          }

          if (item.type === "empty") {
            return (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <IconSymbol name="creditcard.fill" size={32} color={colors.muted} />
                <Text style={[styles.emptyCardTitle, { color: colors.foreground }]}>No Payments Yet</Text>
                <Text style={[styles.emptyCardDesc, { color: colors.muted }]}>
                  Payments will appear here once your subscription is active.
                </Text>
              </View>
            );
          }

          if (item.type === "payment" && "data" in item) {
            const p = item.data;
            const status = STATUS_STYLE[p.status] || STATUS_STYLE.pending;
            return (
              <View style={[styles.paymentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.paymentHeader}>
                  <View>
                    <Text style={[styles.paymentMonth, { color: colors.foreground }]}>
                      {new Date(p.dueDate).toLocaleDateString("en-ZA", { month: "long", year: "numeric" })}
                    </Text>
                    <Text style={[styles.paymentDue, { color: colors.muted }]}>
                      Due: {new Date(p.dueDate).toLocaleDateString("en-ZA")}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={[styles.paymentAmount, { color: colors.foreground }]}>R{Number(p.amount).toLocaleString()}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                      <Text style={[styles.statusText, { color: status.fg }]}>{status.label}</Text>
                    </View>
                  </View>
                </View>
                {p.paidAt && (
                  <Text style={[styles.paidDate, { color: colors.muted }]}>
                    Paid on {new Date(p.paidAt).toLocaleDateString("en-ZA")}
                  </Text>
                )}
              </View>
            );
          }

          return null;
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 16 },
  emptyTitle: { fontSize: 20, fontWeight: "700" },
  ctaBtn: { height: 48, paddingHorizontal: 32, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  ctaBtnText: { color: "#1B2444", fontSize: 16, fontWeight: "700" },
  listContent: { padding: 20, gap: 14 },
  pageTitle: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  summaryRow: { flexDirection: "row", gap: 12 },
  summaryCard: { flex: 1, borderRadius: 14, padding: 16, borderWidth: 1 },
  summaryLabel: { fontSize: 12, fontWeight: "600" },
  summaryAmount: { fontSize: 20, fontWeight: "800", marginTop: 4 },
  emptyCard: { borderRadius: 16, padding: 32, borderWidth: 1, alignItems: "center", gap: 12 },
  emptyCardTitle: { fontSize: 18, fontWeight: "700" },
  emptyCardDesc: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  paymentCard: { borderRadius: 14, padding: 16, borderWidth: 1 },
  paymentHeader: { flexDirection: "row", justifyContent: "space-between" },
  paymentMonth: { fontSize: 15, fontWeight: "700" },
  paymentDue: { fontSize: 12, marginTop: 2 },
  paymentAmount: { fontSize: 17, fontWeight: "700" },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, marginTop: 4 },
  statusText: { fontSize: 11, fontWeight: "700" },
  paidDate: { fontSize: 12, marginTop: 8 },
});
