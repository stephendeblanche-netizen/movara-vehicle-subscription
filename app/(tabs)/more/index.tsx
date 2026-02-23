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

const SUPPORT_CATEGORIES = [
  { value: "billing", label: "Billing" },
  { value: "vehicle", label: "Vehicle" },
  { value: "insurance", label: "Insurance" },
  { value: "maintenance", label: "Maintenance" },
  { value: "account", label: "Account" },
  { value: "other", label: "Other" },
];

const TICKET_STATUS: Record<string, { label: string; bg: string; fg: string }> = {
  open: { label: "Open", bg: "#C9A84C20", fg: "#C9A84C" },
  in_progress: { label: "In Progress", bg: "#5B8DEF20", fg: "#5B8DEF" },
  resolved: { label: "Resolved", bg: "#4ADE8020", fg: "#4ADE80" },
  closed: { label: "Closed", bg: "#64748B20", fg: "#64748B" },
};

export default function MoreScreen() {
  const colors = useColors();
  const { user, isAuthenticated, loading: authLoading, logout, refresh } = useAuth();
  const ticketsQuery = trpc.support.list.useQuery(undefined, { enabled: isAuthenticated });
  const docsQuery = trpc.documents.list.useQuery(undefined, { enabled: isAuthenticated });
  const appQuery = trpc.applications.get.useQuery(undefined, { enabled: isAuthenticated });
  const createTicketMutation = trpc.support.create.useMutation();

  const tickets = ticketsQuery.data ?? [];
  const docs = docsQuery.data ?? [];
  const app = appQuery.data;

  const [showSupport, setShowSupport] = useState(false);
  const [supportForm, setSupportForm] = useState({ subject: "", description: "", category: "" });
  const [activeSection, setActiveSection] = useState<"profile" | "documents" | "support">("profile");

  const onRefresh = useCallback(() => {
    ticketsQuery.refetch();
    docsQuery.refetch();
  }, [ticketsQuery, docsQuery]);

  const handleLogout = useCallback(() => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => logout() },
    ]);
  }, [logout]);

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

  const handleSubmitTicket = useCallback(async () => {
    if (!supportForm.subject || !supportForm.description || !supportForm.category) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }
    if (supportForm.description.length < 10) {
      Alert.alert("Error", "Description must be at least 10 characters.");
      return;
    }
    try {
      await createTicketMutation.mutateAsync({
        subject: supportForm.subject,
        description: supportForm.description,
        category: supportForm.category as any,
      });
      setShowSupport(false);
      setSupportForm({ subject: "", description: "", category: "" });
      ticketsQuery.refetch();
      Alert.alert("Success", "Your support ticket has been submitted.");
    } catch {
      Alert.alert("Error", "Failed to submit ticket. Please try again.");
    }
  }, [supportForm, createTicketMutation, ticketsQuery]);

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
          <IconSymbol name="person.fill" size={48} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sign in to access more features</Text>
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

  const tabs = [
    { key: "profile", label: "Profile" },
    { key: "documents", label: "Documents" },
    { key: "support", label: "Support" },
  ];

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={ticketsQuery.isFetching} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        <MovaraHeader compact />
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>More</Text>

        {/* Section Tabs */}
        <View style={styles.tabRow}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.key}
              onPress={() => setActiveSection(tab.key as any)}
              style={({ pressed }) => [
                styles.tab,
                {
                  backgroundColor: activeSection === tab.key ? colors.accent : colors.surface,
                  borderColor: activeSection === tab.key ? colors.accent : colors.border,
                },
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text style={[styles.tabText, { color: activeSection === tab.key ? "#1B2444" : colors.foreground }]}>{tab.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Profile Section */}
        {activeSection === "profile" && (
          <View style={styles.sectionContent}>
            <View style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
                <Text style={styles.avatarText}>{(user?.name || "U").charAt(0).toUpperCase()}</Text>
              </View>
              <Text style={[styles.profileName, { color: colors.foreground }]}>{user?.name || "User"}</Text>
              <Text style={[styles.profileEmail, { color: colors.muted }]}>{user?.email || "—"}</Text>
            </View>

            {app && (
              <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.infoTitle, { color: colors.foreground }]}>Application Status</Text>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: colors.muted }]}>Reference</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]}>{app.referenceNumber}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: colors.muted }]}>Status</Text>
                  <Text style={[styles.infoValue, { color: colors.accent }]}>{app.status.charAt(0).toUpperCase() + app.status.slice(1)}</Text>
                </View>
              </View>
            )}

            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [styles.logoutBtn, { borderColor: colors.error }, pressed && { opacity: 0.7 }]}
            >
              <Text style={[styles.logoutText, { color: colors.error }]}>Sign Out</Text>
            </Pressable>
          </View>
        )}

        {/* Documents Section */}
        {activeSection === "documents" && (
          <View style={styles.sectionContent}>
            {/* Upload / Manage Documents button */}
            <Pressable
              onPress={() => router.push("/more/documents" as any)}
              style={({ pressed }) => [styles.newTicketBtn, { backgroundColor: colors.accent }, pressed && { opacity: 0.9 }]}
            >
              <IconSymbol name="arrow.up.doc.fill" size={18} color="#1B2444" />
              <Text style={styles.newTicketText}>Upload / Manage Documents</Text>
            </Pressable>

            {docs.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <IconSymbol name="doc.fill" size={32} color={colors.muted} />
                <Text style={[styles.emptyCardTitle, { color: colors.foreground }]}>No Documents Yet</Text>
                <Text style={[styles.emptyCardDesc, { color: colors.muted }]}>
                  Upload your ID, payslip, bank statements, and proof of address. You can upload documents at any time, even after submitting your application.
                </Text>
              </View>
            ) : (
              <>
                {docs.map((doc: any) => (
                  <View key={doc.id} style={[styles.docCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <IconSymbol name="doc.fill" size={24} color={colors.accent} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.docName, { color: colors.foreground }]}>{doc.fileName}</Text>
                      <Text style={[styles.docType, { color: colors.muted }]}>
                        {doc.type.replace(/_/g, " ")} · {new Date(doc.uploadedAt).toLocaleDateString("en-ZA")}
                      </Text>
                    </View>
                  </View>
                ))}
                <Text style={[styles.docsHint, { color: colors.muted }]}>
                  Tap "Upload / Manage Documents" above to add or replace documents.
                </Text>
              </>
            )}
          </View>
        )}

        {/* Support Section */}
        {activeSection === "support" && (
          <View style={styles.sectionContent}>
            <Pressable
              onPress={() => setShowSupport(true)}
              style={({ pressed }) => [styles.newTicketBtn, { backgroundColor: colors.accent }, pressed && { opacity: 0.9 }]}
            >
              <IconSymbol name="plus.circle.fill" size={18} color="#1B2444" />
              <Text style={styles.newTicketText}>New Support Ticket</Text>
            </Pressable>

            {tickets.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <IconSymbol name="questionmark.circle.fill" size={32} color={colors.muted} />
                <Text style={[styles.emptyCardTitle, { color: colors.foreground }]}>No Support Tickets</Text>
                <Text style={[styles.emptyCardDesc, { color: colors.muted }]}>
                  Need help? Create a support ticket and we'll get back to you.
                </Text>
              </View>
            ) : (
              tickets.map((ticket: any) => {
                const status = TICKET_STATUS[ticket.status] || TICKET_STATUS.open;
                return (
                  <View key={ticket.id} style={[styles.ticketCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.ticketHeader}>
                      <Text style={[styles.ticketSubject, { color: colors.foreground }]} numberOfLines={1}>{ticket.subject}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                        <Text style={[styles.statusText, { color: status.fg }]}>{status.label}</Text>
                      </View>
                    </View>
                    <Text style={[styles.ticketDesc, { color: colors.muted }]} numberOfLines={2}>{ticket.description}</Text>
                    <Text style={[styles.ticketDate, { color: colors.muted }]}>
                      {new Date(ticket.createdAt).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      {/* Support Ticket Modal */}
      <Modal visible={showSupport} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalContainer}>
            <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Support Ticket</Text>
                <Pressable onPress={() => setShowSupport(false)} style={({ pressed }) => [pressed && { opacity: 0.6 }]}>
                  <IconSymbol name="xmark.circle.fill" size={28} color={colors.muted} />
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={styles.modalScroll}>
                <Text style={[styles.label, { color: colors.foreground }]}>Category</Text>
                <View style={styles.catGrid}>
                  {SUPPORT_CATEGORIES.map((c) => (
                    <Pressable
                      key={c.value}
                      onPress={() => setSupportForm((p) => ({ ...p, category: c.value }))}
                      style={({ pressed }) => [
                        styles.catChip,
                        {
                          borderColor: supportForm.category === c.value ? colors.accent : colors.border,
                          backgroundColor: supportForm.category === c.value ? colors.accent + "15" : colors.surface,
                        },
                        pressed && { opacity: 0.7 },
                      ]}
                    >
                      <Text style={[styles.catText, { color: supportForm.category === c.value ? colors.accent : colors.foreground }]}>{c.label}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={[styles.label, { color: colors.foreground, marginTop: 16 }]}>Subject</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }]}
                  value={supportForm.subject}
                  onChangeText={(v) => setSupportForm((p) => ({ ...p, subject: v }))}
                  placeholder="Brief summary of your issue"
                  placeholderTextColor={colors.muted}
                  returnKeyType="next"
                />

                <Text style={[styles.label, { color: colors.foreground, marginTop: 16 }]}>Description</Text>
                <TextInput
                  style={[styles.textArea, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }]}
                  value={supportForm.description}
                  onChangeText={(v) => setSupportForm((p) => ({ ...p, description: v }))}
                  placeholder="Describe your issue in detail..."
                  placeholderTextColor={colors.muted}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />

                <Pressable
                  onPress={handleSubmitTicket}
                  disabled={createTicketMutation.isPending}
                  style={({ pressed }) => [
                    styles.submitBtn,
                    { backgroundColor: colors.accent },
                    pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
                    createTicketMutation.isPending && { opacity: 0.6 },
                  ]}
                >
                  {createTicketMutation.isPending ? <ActivityIndicator color="#1B2444" /> : <Text style={styles.submitBtnText}>Submit Ticket</Text>}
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
  scrollContent: { padding: 20, gap: 16, paddingBottom: 40 },
  pageTitle: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  tabRow: { flexDirection: "row", gap: 8 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: "center" },
  tabText: { fontSize: 14, fontWeight: "600" },
  sectionContent: { gap: 14 },
  profileCard: { borderRadius: 16, padding: 24, borderWidth: 1, alignItems: "center", gap: 8 },
  avatar: { width: 64, height: 64, borderRadius: 32, justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#1B2444", fontSize: 26, fontWeight: "800" },
  profileName: { fontSize: 20, fontWeight: "700" },
  profileEmail: { fontSize: 14 },
  infoCard: { borderRadius: 14, padding: 16, borderWidth: 1 },
  infoTitle: { fontSize: 16, fontWeight: "700", marginBottom: 10 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 },
  infoLabel: { fontSize: 14 },
  infoValue: { fontSize: 14, fontWeight: "600" },
  logoutBtn: { borderRadius: 14, borderWidth: 1.5, padding: 16, alignItems: "center" },
  logoutText: { fontSize: 16, fontWeight: "700" },
  emptyCard: { borderRadius: 16, padding: 32, borderWidth: 1, alignItems: "center", gap: 12 },
  emptyCardTitle: { fontSize: 18, fontWeight: "700" },
  emptyCardDesc: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  docCard: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 14, padding: 16, borderWidth: 1 },
  docName: { fontSize: 15, fontWeight: "600" },
  docType: { fontSize: 12, marginTop: 2 },
  docsHint: { fontSize: 12, textAlign: "center", lineHeight: 18, paddingHorizontal: 10, marginTop: 4 },
  newTicketBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 48, borderRadius: 12 },
  newTicketText: { color: "#1B2444", fontSize: 15, fontWeight: "700" },
  ticketCard: { borderRadius: 14, padding: 16, borderWidth: 1 },
  ticketHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ticketSubject: { fontSize: 15, fontWeight: "700", flex: 1, marginRight: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: "700" },
  ticketDesc: { fontSize: 13, lineHeight: 20, marginTop: 8 },
  ticketDate: { fontSize: 12, marginTop: 8 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContainer: { maxHeight: "85%" },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: "700" },
  modalScroll: { gap: 12, paddingBottom: 20 },
  label: { fontSize: 14, fontWeight: "600" },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  catText: { fontSize: 13, fontWeight: "500" },
  input: { height: 50, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, fontSize: 16 },
  textArea: { borderRadius: 12, borderWidth: 1, padding: 16, fontSize: 15, minHeight: 100 },
  submitBtn: { height: 52, borderRadius: 14, justifyContent: "center", alignItems: "center", marginTop: 8 },
  submitBtnText: { color: "#1B2444", fontSize: 16, fontWeight: "700" },
});
