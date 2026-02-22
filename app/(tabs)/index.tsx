import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
  StyleSheet,
  Platform,
} from "react-native";
import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  active: { label: "Active", color: "#16A34A" },
  pending: { label: "Pending Review", color: "#D97706" },
  submitted: { label: "Submitted", color: "#D97706" },
  under_review: { label: "Under Review", color: "#D97706" },
  draft: { label: "Draft", color: "#64748B" },
  approved: { label: "Approved", color: "#16A34A" },
  rejected: { label: "Rejected", color: "#DC2626" },
  suspended: { label: "Suspended", color: "#DC2626" },
};

export default function HomeScreen() {
  const colors = useColors();
  const { user, isAuthenticated, loading: authLoading, refresh } = useAuth();

  const subscriptionQuery = trpc.subscriptions.getActive.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const applicationQuery = trpc.applications.get.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const onRefresh = useCallback(() => {
    subscriptionQuery.refetch();
    applicationQuery.refetch();
  }, [subscriptionQuery, applicationQuery]);

  const [guestLoading, setGuestLoading] = useState(false);

  const handleGuestLogin = useCallback(async () => {
    setGuestLoading(true);
    try {
      const result = await Api.guestLogin();
      if (result) {
        // Store the session token (works on both web and native)
        await Auth.setSessionToken(result.sessionToken);
        if (result.user) {
          const userInfo: Auth.User = {
            id: result.user.id,
            openId: result.user.openId,
            name: result.user.name,
            email: result.user.email,
            loginMethod: result.user.loginMethod,
            lastSignedIn: new Date(result.user.lastSignedIn || Date.now()),
          };
          await Auth.setUserInfo(userInfo);
        }
        refresh();
      } else {
        setGuestLoading(false);
      }
    } catch {
      setGuestLoading(false);
    }
  }, [refresh]);

  if (authLoading) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="p-6">
        <View style={styles.center}>
          <Image
            source={require("@/assets/images/icon.png")}
            style={styles.heroLogo}
            contentFit="contain"
          />
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>Movara</Text>
          <Text style={[styles.heroSubtitle, { color: colors.muted }]}>
            Your road to mobility starts here. Insurance, maintenance and repairs all included in your monthly subscription.
          </Text>
          <Pressable
            onPress={() => router.push("/login")}
            style={({ pressed }) => [
              styles.ctaButton,
              { backgroundColor: colors.accent },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
            ]}
          >
            <Text style={styles.ctaButtonText}>Sign In to Apply</Text>
          </Pressable>
          <Pressable
            onPress={handleGuestLogin}
            disabled={guestLoading}
            style={({ pressed }) => [
              styles.guestButton,
              { borderColor: colors.border },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
              guestLoading && { opacity: 0.6 },
            ]}
          >
            {guestLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text style={[styles.guestButtonText, { color: colors.primary }]}>Continue as Guest (Demo)</Text>
            )}
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  const sub = subscriptionQuery.data;
  const app = applicationQuery.data;
  const hasSubscription = !!sub;
  const hasApplication = !!app;

  const quickActions = [
    { icon: "creditcard.fill" as const, label: "Payments", route: "/(tabs)/payments" },
    { icon: "wrench.fill" as const, label: "Service", route: "/(tabs)/maintenance" },
    { icon: "doc.fill" as const, label: "Documents", route: "/(tabs)/more" },
    { icon: "questionmark.circle.fill" as const, label: "Support", route: "/(tabs)/more" },
  ];

  const monthsCompleted = sub
    ? Math.max(0, Math.min(36, Math.floor((Date.now() - new Date(sub.startDate).getTime()) / (30.44 * 24 * 60 * 60 * 1000))))
    : 0;

  const sections = [
    { key: "header" },
    ...(hasSubscription ? [{ key: "subscription" }] : []),
    ...(hasApplication && !hasSubscription ? [{ key: "application" }] : []),
    ...(!hasApplication && !hasSubscription ? [{ key: "apply_cta" }] : []),
    { key: "quick_actions" },
    ...(hasSubscription ? [{ key: "progress" }] : []),
  ];

  return (
    <ScreenContainer>
      <FlatList
        data={sections}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={subscriptionQuery.isFetching} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        renderItem={({ item }) => {
          if (item.key === "header") {
            return (
              <View style={styles.header}>
                <Text style={[styles.greeting, { color: colors.muted }]}>Welcome back,</Text>
                <Text style={[styles.userName, { color: colors.foreground }]}>{user?.name || "Subscriber"}</Text>
              </View>
            );
          }

          if (item.key === "subscription") {
            const statusInfo = STATUS_LABELS[sub!.status] || { label: sub!.status, color: colors.muted };
            return (
              <Pressable
                onPress={() => router.push("/(tabs)/vehicle" as any)}
                style={({ pressed }) => [
                  styles.subscriptionCard,
                  { backgroundColor: colors.primary, borderColor: colors.primary },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <View style={styles.subCardHeader}>
                  <Text style={styles.subCardTitle}>
                    {sub!.assignedMake} {sub!.assignedModel}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + "30" }]}>
                    <Text style={[styles.statusText, { color: "#fff" }]}>{statusInfo.label}</Text>
                  </View>
                </View>
                <Text style={styles.subCardYear}>{sub!.assignedYear} · {sub!.assignedColour}</Text>
                <View style={styles.subCardFooter}>
                  <View>
                    <Text style={styles.subCardLabel}>Monthly Payment</Text>
                    <Text style={styles.subCardAmount}>R{Number(sub!.monthlyPayment).toLocaleString()}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.subCardLabel}>Next Payment</Text>
                    <Text style={styles.subCardAmount}>
                      {sub!.nextPaymentDate ? new Date(sub!.nextPaymentDate).toLocaleDateString("en-ZA", { day: "numeric", month: "short" }) : "—"}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          }

          if (item.key === "application") {
            const statusInfo = STATUS_LABELS[app!.status] || { label: app!.status, color: colors.muted };
            return (
              <Pressable
                onPress={() => {
                  if (app!.status === "draft") router.push("/apply");
                }}
                style={({ pressed }) => [
                  styles.applicationCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <View style={styles.subCardHeader}>
                  <Text style={[styles.appCardTitle, { color: colors.foreground }]}>Your Application</Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + "15" }]}>
                    <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
                  </View>
                </View>
                <Text style={[styles.appCardRef, { color: colors.muted }]}>Ref: {app!.referenceNumber}</Text>
                {app!.status === "draft" && (
                  <Text style={[styles.appCardCta, { color: colors.accent }]}>Tap to continue your application →</Text>
                )}
                {app!.status === "submitted" && (
                  <Text style={[styles.appCardCta, { color: colors.muted }]}>We're reviewing your application. We'll be in touch soon.</Text>
                )}
              </Pressable>
            );
          }

          if (item.key === "apply_cta") {
            return (
              <Pressable
                onPress={() => router.push("/apply")}
                style={({ pressed }) => [
                  styles.applyCard,
                  { backgroundColor: colors.accent },
                  pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
                ]}
              >
                <IconSymbol name="car.fill" size={32} color="#fff" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.applyTitle}>Apply for a Vehicle</Text>
                  <Text style={styles.applySubtitle}>Get on the road in 3 easy steps</Text>
                </View>
                <IconSymbol name="chevron.right" size={20} color="#fff" />
              </Pressable>
            );
          }

          if (item.key === "quick_actions") {
            return (
              <View style={styles.quickActionsGrid}>
                {quickActions.map((action) => (
                  <Pressable
                    key={action.label}
                    onPress={() => router.push(action.route as any)}
                    style={({ pressed }) => [
                      styles.quickAction,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <View style={[styles.quickActionIcon, { backgroundColor: colors.primary + "12" }]}>
                      <IconSymbol name={action.icon} size={22} color={colors.primary} />
                    </View>
                    <Text style={[styles.quickActionLabel, { color: colors.foreground }]}>{action.label}</Text>
                  </Pressable>
                ))}
              </View>
            );
          }

          if (item.key === "progress") {
            const pct = Math.round((monthsCompleted / 36) * 100);
            return (
              <View style={[styles.progressCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.progressTitle, { color: colors.foreground }]}>Subscription Progress</Text>
                <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                  <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.accent }]} />
                </View>
                <Text style={[styles.progressLabel, { color: colors.muted }]}>
                  {monthsCompleted} of 36 months completed ({pct}%)
                </Text>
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
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  heroIcon: { width: 96, height: 96, borderRadius: 24, justifyContent: "center", alignItems: "center", marginBottom: 24 },
  heroLogo: { width: 120, height: 120, borderRadius: 24, marginBottom: 24 },
  heroTitle: { fontSize: 32, fontWeight: "800", letterSpacing: -0.5 },
  heroSubtitle: { fontSize: 16, textAlign: "center", marginTop: 12, lineHeight: 24, paddingHorizontal: 20 },
  ctaButton: { marginTop: 32, height: 56, paddingHorizontal: 40, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  ctaButtonText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  listContent: { padding: 20, gap: 16 },
  header: { marginBottom: 4 },
  greeting: { fontSize: 15 },
  userName: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5, marginTop: 2 },
  subscriptionCard: { borderRadius: 20, padding: 20, borderWidth: 1 },
  subCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  subCardTitle: { fontSize: 20, fontWeight: "700", color: "#fff" },
  subCardYear: { fontSize: 14, color: "rgba(255,255,255,0.7)", marginTop: 4 },
  subCardFooter: { flexDirection: "row", justifyContent: "space-between", marginTop: 20 },
  subCardLabel: { fontSize: 12, color: "rgba(255,255,255,0.6)" },
  subCardAmount: { fontSize: 18, fontWeight: "700", color: "#fff", marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 12, fontWeight: "600" },
  applicationCard: { borderRadius: 16, padding: 20, borderWidth: 1 },
  appCardTitle: { fontSize: 18, fontWeight: "700" },
  appCardRef: { fontSize: 13, marginTop: 4 },
  appCardCta: { fontSize: 14, fontWeight: "600", marginTop: 12 },
  applyCard: { borderRadius: 16, padding: 20, flexDirection: "row", alignItems: "center", gap: 16 },
  applyTitle: { fontSize: 18, fontWeight: "700", color: "#fff" },
  applySubtitle: { fontSize: 13, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  quickActionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  quickAction: { width: "47%", borderRadius: 14, padding: 16, borderWidth: 1, alignItems: "center", gap: 10 },
  quickActionIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  quickActionLabel: { fontSize: 13, fontWeight: "600" },
  progressCard: { borderRadius: 16, padding: 20, borderWidth: 1 },
  progressTitle: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  progressBar: { height: 8, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 4 },
  progressLabel: { fontSize: 13, marginTop: 8 },
  guestButton: { marginTop: 12, height: 56, paddingHorizontal: 40, borderRadius: 16, justifyContent: "center", alignItems: "center", borderWidth: 1.5 },
  guestButtonText: { fontSize: 17, fontWeight: "700" },
});
