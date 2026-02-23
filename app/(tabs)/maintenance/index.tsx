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
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  StyleSheet,
} from "react-native";

const REQUEST_TYPES = [
  { value: "scheduled_service", label: "Scheduled Service", icon: "clock.fill" as const },
  { value: "repair", label: "Repair", icon: "wrench.fill" as const },
  { value: "tyre", label: "Tyre Replacement", icon: "car.fill" as const },
  { value: "battery", label: "Battery", icon: "exclamationmark.triangle.fill" as const },
  { value: "other", label: "Other", icon: "ellipsis.circle.fill" as const },
];

const STATUS_STYLE: Record<string, { label: string; bg: string; fg: string }> = {
  open: { label: "Open", bg: "#C9A84C20", fg: "#C9A84C" },
  in_progress: { label: "In Progress", bg: "#5B8DEF20", fg: "#5B8DEF" },
  completed: { label: "Completed", bg: "#4ADE8020", fg: "#4ADE80" },
  cancelled: { label: "Cancelled", bg: "#64748B20", fg: "#64748B" },
};

export default function MaintenanceScreen() {
  const colors = useColors();
  const { isAuthenticated, loading: authLoading, refresh } = useAuth();
  const maintenanceQuery = trpc.maintenance.list.useQuery(undefined, { enabled: isAuthenticated });
  const subQuery = trpc.subscriptions.getActive.useQuery(undefined, { enabled: isAuthenticated });
  const createMutation = trpc.maintenance.create.useMutation();

  const requests = maintenanceQuery.data ?? [];
  const sub = subQuery.data;
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ type: "", description: "" });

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

  const onRefresh = useCallback(() => {
    maintenanceQuery.refetch();
  }, [maintenanceQuery]);

  const handleSubmit = useCallback(async () => {
    if (!sub || !form.type || form.description.length < 10) {
      Alert.alert("Error", "Please select a type and provide a description (at least 10 characters).");
      return;
    }
    try {
      await createMutation.mutateAsync({
        subscriptionId: sub.id,
        type: form.type as any,
        description: form.description,
      });
      setShowModal(false);
      setForm({ type: "", description: "" });
      maintenanceQuery.refetch();
    } catch (err) {
      Alert.alert("Error", "Failed to submit request. Please try again.");
    }
  }, [sub, form, createMutation, maintenanceQuery]);

  if (authLoading) {
    return (
      <ScreenContainer className="p-6">
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </ScreenContainer>
    );
  }

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="p-6">
        <View style={styles.center}>
          <IconSymbol name="wrench.fill" size={48} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sign in to manage service</Text>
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

  const sections = [
    { key: "header", type: "header" as const },
    ...requests.map((r: any) => ({ key: `req-${r.id}`, type: "request" as const, data: r })),
    ...(requests.length === 0 ? [{ key: "empty", type: "empty" as const }] : []),
  ];

  return (
    <ScreenContainer>
      <FlatList
        data={sections}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={maintenanceQuery.isFetching} onRefresh={onRefresh} tintColor={colors.accent} />}
        renderItem={({ item }) => {
          if (item.type === "header") {
            return (
              <View>
                <MovaraHeader compact />
                <View style={styles.headerRow}>
                  <Text style={[styles.pageTitle, { color: colors.foreground }]}>Service & Repairs</Text>
                  {sub && (
                    <Pressable
                      onPress={() => setShowModal(true)}
                      style={({ pressed }) => [styles.addBtn, { backgroundColor: colors.accent }, pressed && { opacity: 0.9 }]}
                    >
                      <IconSymbol name="plus.circle.fill" size={18} color="#1B2444" />
                      <Text style={styles.addBtnText}>New Request</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          }

          if (item.type === "empty") {
            return (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <IconSymbol name="wrench.fill" size={32} color={colors.muted} />
                <Text style={[styles.emptyCardTitle, { color: colors.foreground }]}>No Service Requests</Text>
                <Text style={[styles.emptyCardDesc, { color: colors.muted }]}>
                  {sub ? "Tap 'New Request' to report a service need." : "Service requests will appear here once your subscription is active."}
                </Text>
              </View>
            );
          }

          if (item.type === "request" && "data" in item) {
            const r = item.data;
            const status = STATUS_STYLE[r.status] || STATUS_STYLE.open;
            const typeInfo = REQUEST_TYPES.find((t) => t.value === r.type);
            return (
              <View style={[styles.requestCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.requestHeader}>
                  <View style={[styles.requestIcon, { backgroundColor: colors.accent + "18" }]}>
                    <IconSymbol name={typeInfo?.icon || "wrench.fill"} size={20} color={colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.requestType, { color: colors.foreground }]}>{typeInfo?.label || r.type}</Text>
                    <Text style={[styles.requestDate, { color: colors.muted }]}>
                      {new Date(r.createdAt).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                    <Text style={[styles.statusText, { color: status.fg }]}>{status.label}</Text>
                  </View>
                </View>
                <Text style={[styles.requestDesc, { color: colors.muted }]} numberOfLines={3}>{r.description}</Text>
              </View>
            );
          }
          return null;
        }}
      />

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalContainer}>
            <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Service Request</Text>
                <Pressable onPress={() => setShowModal(false)} style={({ pressed }) => [pressed && { opacity: 0.6 }]}>
                  <IconSymbol name="xmark.circle.fill" size={28} color={colors.muted} />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.modalScroll}>
                <Text style={[styles.label, { color: colors.foreground }]}>Type of Service</Text>
                <View style={styles.typeGrid}>
                  {REQUEST_TYPES.map((t) => (
                    <Pressable
                      key={t.value}
                      onPress={() => setForm((p) => ({ ...p, type: t.value }))}
                      style={({ pressed }) => [
                        styles.typeChip,
                        {
                          borderColor: form.type === t.value ? colors.accent : colors.border,
                          backgroundColor: form.type === t.value ? colors.accent + "15" : colors.surface,
                        },
                        pressed && { opacity: 0.7 },
                      ]}
                    >
                      <IconSymbol name={t.icon} size={18} color={form.type === t.value ? colors.accent : colors.muted} />
                      <Text style={[styles.typeLabel, { color: form.type === t.value ? colors.accent : colors.foreground }]}>{t.label}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={[styles.label, { color: colors.foreground, marginTop: 16 }]}>Description</Text>
                <TextInput
                  style={[styles.textArea, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }]}
                  value={form.description}
                  onChangeText={(v) => setForm((p) => ({ ...p, description: v }))}
                  placeholder="Describe the issue or service needed..."
                  placeholderTextColor={colors.muted}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />

                <Pressable
                  onPress={handleSubmit}
                  disabled={createMutation.isPending}
                  style={({ pressed }) => [
                    styles.submitBtn,
                    { backgroundColor: colors.accent },
                    pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
                    createMutation.isPending && { opacity: 0.6 },
                  ]}
                >
                  {createMutation.isPending ? <ActivityIndicator color="#1B2444" /> : <Text style={styles.submitBtnText}>Submit Request</Text>}
                </Pressable>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 16 },
  emptyTitle: { fontSize: 20, fontWeight: "700" },
  ctaBtn: { height: 48, paddingHorizontal: 32, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  ctaBtnText: { color: "#1B2444", fontSize: 16, fontWeight: "700" },
  listContent: { padding: 20, gap: 14 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pageTitle: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: "#1B2444", fontSize: 13, fontWeight: "700" },
  emptyCard: { borderRadius: 16, padding: 32, borderWidth: 1, alignItems: "center", gap: 12 },
  emptyCardTitle: { fontSize: 18, fontWeight: "700" },
  emptyCardDesc: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  requestCard: { borderRadius: 14, padding: 16, borderWidth: 1 },
  requestHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  requestIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  requestType: { fontSize: 15, fontWeight: "700" },
  requestDate: { fontSize: 12, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: "700" },
  requestDesc: { fontSize: 13, lineHeight: 20, marginTop: 10 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContainer: { maxHeight: "85%" },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: "700" },
  modalScroll: { gap: 12, paddingBottom: 20 },
  label: { fontSize: 14, fontWeight: "600" },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeChip: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  typeLabel: { fontSize: 13, fontWeight: "500" },
  textArea: { borderRadius: 12, borderWidth: 1, padding: 16, fontSize: 15, minHeight: 100 },
  submitBtn: { height: 52, borderRadius: 14, justifyContent: "center", alignItems: "center", marginTop: 8 },
  submitBtnText: { color: "#1B2444", fontSize: 16, fontWeight: "700" },
});
