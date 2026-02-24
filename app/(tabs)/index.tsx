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
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  Text,
  View,
  StyleSheet,
  Platform,
} from "react-native";
import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";
import { MovaraHeader } from "@/components/movara-header";
import { getVehicleImage } from "@/lib/vehicle-images";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  active: { label: "Active", color: "#4ADE80" },
  pending: { label: "Pending Review", color: "#C9A84C" },
  submitted: { label: "Submitted", color: "#C9A84C" },
  under_review: { label: "Under Review", color: "#C9A84C" },
  draft: { label: "Draft", color: "#8B92A8" },
  approved: { label: "Approved", color: "#4ADE80" },
  rejected: { label: "Rejected", color: "#F87171" },
  suspended: { label: "Suspended", color: "#F87171" },
  cancelled: { label: "Cancelled", color: "#64748B" },
};

export default function HomeScreen() {
  const colors = useColors();
  const { user, isAuthenticated, loading: authLoading, refresh, logout } = useAuth();
  const utils = trpc.useUtils();

  const subscriptionQuery = trpc.subscriptions.getActive.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const applicationsQuery = trpc.applications.listAll.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const cancelMutation = trpc.applications.cancel.useMutation();

  const onRefresh = useCallback(() => {
    subscriptionQuery.refetch();
    applicationsQuery.refetch();
  }, [subscriptionQuery, applicationsQuery]);

  const [guestLoading, setGuestLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<{ id: number; ref: string } | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const handleGuestLogin = useCallback(async () => {
    setGuestLoading(true);
    try {
      const result = await Api.guestLogin();
      if (result) {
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

  const handleCancelPress = useCallback(
    (appId: number, refNumber: string) => {
      if (Platform.OS === "web") {
        setCancelTarget({ id: appId, ref: refNumber });
      } else {
        Alert.alert(
          "Cancel Application",
          `Are you sure you want to cancel application ${refNumber}? This action cannot be undone.`,
          [
            { text: "Keep Application", style: "cancel" },
            {
              text: "Cancel Application",
              style: "destructive",
              onPress: () => confirmCancel(appId),
            },
          ]
        );
      }
    },
    []
  );

  const confirmCancel = useCallback(
    async (appId: number) => {
      setCancelling(true);
      try {
        await cancelMutation.mutateAsync({ applicationId: appId });
        utils.applications.listAll.invalidate();
        setCancelTarget(null);
        if (Platform.OS !== "web") {
          Alert.alert("Cancelled", "Your application has been cancelled.");
        }
      } catch (e: any) {
        if (Platform.OS === "web") {
          setCancelTarget(null);
        } else {
          Alert.alert("Error", e.message || "Failed to cancel application.");
        }
      } finally {
        setCancelling(false);
      }
    },
    [cancelMutation, utils]
  );

  if (authLoading) {
    return (
      <ScreenContainer>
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
          <Image
            source={require("@/assets/images/icon.png")}
            style={styles.heroLogo}
            contentFit="contain"
          />
          <Text style={[styles.heroTitle, { color: colors.accent }]}>Movara</Text>
          <Text style={[styles.heroPowered, { color: colors.muted }]}>Powered by Sfera</Text>
          <Text style={[styles.heroSubtitle, { color: colors.foreground }]}>
            Your road to mobility starts here. Insurance, maintenance and repairs all included in your monthly subscription.
          </Text>
          <Pressable
            onPress={handleGuestLogin}
            disabled={guestLoading}
            style={({ pressed }) => [
              styles.ctaButton,
              { backgroundColor: colors.accent },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
              guestLoading && { opacity: 0.6 },
            ]}
          >
            {guestLoading ? (
              <ActivityIndicator color="#1B2444" />
            ) : (
              <Text style={styles.ctaButtonText}>Get Started</Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => setShowHowItWorks(true)}
            style={({ pressed }) => [
              styles.howItWorksButton,
              { borderColor: colors.accent },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.8 },
            ]}
          >
            <IconSymbol name="info.circle.fill" size={20} color={colors.accent} />
            <Text style={[styles.howItWorksButtonText, { color: colors.accent }]}>How It Works</Text>
          </Pressable>
        </View>

        {/* How It Works Modal */}
        <Modal
          visible={showHowItWorks}
          transparent
          animationType="fade"
          onRequestClose={() => setShowHowItWorks(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowHowItWorks(false)}
          >
            <Pressable
              style={[styles.howItWorksModal, { backgroundColor: "#1B2444", borderColor: colors.accent + "40" }]}
              onPress={() => {}}
            >
              <Text style={[styles.howItWorksTitle, { color: colors.accent }]}>How It Works</Text>

              <View style={styles.howItWorksStep}>
                <View style={[styles.stepNumber, { backgroundColor: colors.accent }]}>
                  <Text style={styles.stepNumberText}>1</Text>
                </View>
                <Text style={styles.howItWorksText}>
                  Rent a new vehicle for 36 months — select from our range of quality vehicles.
                </Text>
              </View>

              <View style={styles.howItWorksStep}>
                <View style={[styles.stepNumber, { backgroundColor: colors.accent }]}>
                  <Text style={styles.stepNumberText}>2</Text>
                </View>
                <Text style={styles.howItWorksText}>
                  Pay a deposit up front and a single monthly instalment that covers your vehicle subscription, insurance, repairs and maintenance.
                </Text>
              </View>

              <View style={styles.howItWorksStep}>
                <View style={[styles.stepNumber, { backgroundColor: colors.accent }]}>
                  <Text style={styles.stepNumberText}>3</Text>
                </View>
                <Text style={styles.howItWorksText}>
                  At the end of 36 months, you can either return the vehicle, purchase it outright from Movara (we will guarantee your purchase price up front) or extend your rental period for a further 24 months (no second deposit required).
                </Text>
              </View>

              <View style={[styles.mileageNote, { backgroundColor: colors.accent + "15", borderColor: colors.accent + "30" }]}>
                <IconSymbol name="info.circle.fill" size={18} color={colors.accent} />
                <Text style={[styles.mileageText, { color: colors.accent }]}>
                  Mileage restrictions apply — 2 500 km's per month
                </Text>
              </View>

              <Pressable
                onPress={() => setShowHowItWorks(false)}
                style={({ pressed }) => [
                  styles.howItWorksCloseBtn,
                  { backgroundColor: colors.accent },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={styles.howItWorksCloseBtnText}>Got It</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </ScreenContainer>
    );
  }

  const sub = subscriptionQuery.data;
  const applications = applicationsQuery.data ?? [];
  const activeApplications = applications.filter((a: any) => a.status !== "cancelled");
  const hasSubscription = !!sub;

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
    ...activeApplications.map((a: any) => ({ key: `app_${a.id}`, appData: a })),
    { key: "new_application" },
    { key: "quick_actions" },
    ...(hasSubscription ? [{ key: "progress" }] : []),
    ...(applications.filter((a: any) => a.status === "cancelled").length > 0 ? [{ key: "cancelled_header" }] : []),
    ...applications.filter((a: any) => a.status === "cancelled").map((a: any) => ({ key: `cancelled_${a.id}`, appData: a })),
    { key: "sign_out" },
  ];

  return (
    <ScreenContainer>
      <FlatList
        data={sections}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={applicationsQuery.isFetching} onRefresh={onRefresh} tintColor={colors.accent} />
        }
        renderItem={({ item }) => {
          if (item.key === "header") {
            return (
              <View style={styles.header}>
                <MovaraHeader compact />
                <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
                  <Text style={[styles.greeting, { color: colors.muted }]}>Welcome back,</Text>
                  <Text style={[styles.userName, { color: colors.foreground }]}>{user?.name || "Subscriber"}</Text>
                </View>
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
                  { backgroundColor: "#243060", borderColor: colors.accent + "40" },
                  pressed && { opacity: 0.9 },
                ]}
              >
                {(() => {
                  const img = getVehicleImage(sub!.assignedMake || "", sub!.assignedModel || "", sub!.assignedColour || "");
                  return img ? (
                    <Image source={img} style={styles.subCardImage} contentFit="cover" />
                  ) : null;
                })()}
                <View style={styles.subCardHeader}>
                  <Text style={[styles.subCardTitle, { color: colors.accent }]}>
                    {sub!.assignedMake} {sub!.assignedModel}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + "25" }]}>
                    <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
                  </View>
                </View>
                <Text style={styles.subCardYear}>{sub!.assignedYear} · {sub!.assignedColour}</Text>
                <View style={styles.subCardFooter}>
                  <View>
                    <Text style={styles.subCardLabel}>Monthly Payment</Text>
                    <Text style={[styles.subCardAmount, { color: colors.accent }]}>R{Number(sub!.monthlyPayment).toLocaleString()}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.subCardLabel}>Next Payment</Text>
                    <Text style={[styles.subCardAmount, { color: colors.accent }]}>
                      {sub!.nextPaymentDate ? new Date(sub!.nextPaymentDate).toLocaleDateString("en-ZA", { day: "numeric", month: "short" }) : "—"}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          }

          // Active application cards (draft, submitted, under_review, approved, rejected)
          if (item.key.startsWith("app_") && (item as any).appData) {
            const appData = (item as any).appData;
            const statusInfo = STATUS_LABELS[appData.status] || { label: appData.status, color: colors.muted };
            const canCancel = ["draft", "submitted", "under_review"].includes(appData.status);
            const canResume = appData.status === "draft";
            return (
              <View style={[styles.applicationCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.subCardHeader}>
                  <Text style={[styles.appCardTitle, { color: colors.foreground }]}>Application</Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + "20" }]}>
                    <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
                  </View>
                </View>
                <Text style={[styles.appCardRef, { color: colors.muted }]}>Ref: {appData.referenceNumber}</Text>
                {appData.vehicleId && appData.firstName && (
                  <Text style={[styles.appCardDetail, { color: colors.foreground }]}>
                    {appData.firstName} {appData.lastName}
                  </Text>
                )}
                {appData.status === "submitted" && (
                  <Text style={[styles.appCardCta, { color: colors.muted }]}>We're reviewing your application. We'll be in touch soon.</Text>
                )}
                {appData.status === "approved" && (
                  <Text style={[styles.appCardCta, { color: colors.success }]}>Congratulations! Your application has been approved.</Text>
                )}
                {appData.status === "rejected" && (
                  <Text style={[styles.appCardCta, { color: colors.error }]}>Unfortunately your application was not approved.</Text>
                )}
                <View style={styles.appCardActions}>
                  {canResume && (
                    <Pressable
                      onPress={() => router.push(`/apply?applicationId=${appData.id}` as any)}
                      style={({ pressed }) => [
                        styles.appActionBtn,
                        { backgroundColor: colors.accent },
                        pressed && { opacity: 0.9 },
                      ]}
                    >
                      <Text style={styles.appActionBtnText}>Continue</Text>
                    </Pressable>
                  )}
                  {canCancel && (
                    <Pressable
                      onPress={() => handleCancelPress(appData.id, appData.referenceNumber)}
                      disabled={cancelMutation.isPending || cancelling}
                      style={({ pressed }) => [
                        styles.appCancelBtn,
                        { borderColor: colors.error },
                        pressed && { opacity: 0.7 },
                        cancelMutation.isPending && { opacity: 0.5 },
                      ]}
                    >
                      <Text style={[styles.appCancelBtnText, { color: colors.error }]}>Cancel</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          }

          if (item.key === "new_application") {
            return (
              <Pressable
                onPress={() => router.push("/apply")}
                style={({ pressed }) => [
                  styles.applyCard,
                  { backgroundColor: colors.accent },
                  pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
                ]}
              >
                <IconSymbol name="car.fill" size={32} color="#1B2444" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.applyTitle}>
                    {activeApplications.length > 0 ? "New Application" : "Apply for a Vehicle"}
                  </Text>
                  <Text style={styles.applySubtitle}>
                    {activeApplications.length > 0
                      ? "Start another vehicle application"
                      : "Get on the road in 3 easy steps"}
                  </Text>
                </View>
                <IconSymbol name="chevron.right" size={20} color="#1B2444" />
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
                    <View style={[styles.quickActionIcon, { backgroundColor: colors.accent + "18" }]}>
                      <IconSymbol name={action.icon} size={22} color={colors.accent} />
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

          if (item.key === "cancelled_header") {
            return (
              <Text style={[styles.sectionHeader, { color: colors.muted }]}>Cancelled Applications</Text>
            );
          }

          if (item.key === "sign_out") {
            return (
              <View style={{ alignItems: "center", marginTop: 8 }}>
                <Pressable
                  onPress={logout}
                  style={({ pressed }) => [
                    styles.signOutButton,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <IconSymbol name="arrow.backward" size={18} color={colors.muted} />
                  <Text style={[styles.signOutButtonText, { color: colors.muted }]}>Sign Out</Text>
                </Pressable>
              </View>
            );
          }

          // Cancelled application cards
          if (item.key.startsWith("cancelled_") && (item as any).appData) {
            const appData = (item as any).appData;
            return (
              <View style={[styles.cancelledCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.subCardHeader}>
                  <Text style={[styles.cancelledTitle, { color: colors.muted }]}>Application</Text>
                  <View style={[styles.statusBadge, { backgroundColor: "#64748B20" }]}>
                    <Text style={[styles.statusText, { color: "#64748B" }]}>Cancelled</Text>
                  </View>
                </View>
                <Text style={[styles.cancelledRef, { color: colors.muted }]}>Ref: {appData.referenceNumber}</Text>
              </View>
            );
          }

          return null;
        }}
      />

      {/* Cross-platform cancel confirmation modal for web */}
      <Modal
        visible={!!cancelTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelTarget(null)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => !cancelling && setCancelTarget(null)}
        >
          <Pressable style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => {}}>
            <IconSymbol name="xmark.circle.fill" size={48} color={colors.error} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Cancel Application?</Text>
            <Text style={[styles.modalMessage, { color: colors.muted }]}>
              Are you sure you want to cancel application {cancelTarget?.ref}? This action cannot be undone.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setCancelTarget(null)}
                disabled={cancelling}
                style={({ pressed }) => [
                  styles.modalKeepBtn,
                  { borderColor: colors.border },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={[styles.modalKeepText, { color: colors.foreground }]}>Keep Application</Text>
              </Pressable>
              <Pressable
                onPress={() => cancelTarget && confirmCancel(cancelTarget.id)}
                disabled={cancelling}
                style={({ pressed }) => [
                  styles.modalCancelBtn,
                  { backgroundColor: colors.error },
                  pressed && { opacity: 0.8 },
                  cancelling && { opacity: 0.6 },
                ]}
              >
                {cancelling ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalCancelText}>Cancel Application</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  heroLogo: { width: 120, height: 120, borderRadius: 24, marginBottom: 24 },
  heroTitle: { fontSize: 36, fontWeight: "800", letterSpacing: 1 },
  heroPowered: { fontSize: 14, marginTop: 4, letterSpacing: 0.5 },
  heroSubtitle: { fontSize: 15, textAlign: "center", marginTop: 16, lineHeight: 24, paddingHorizontal: 20 },
  ctaButton: { marginTop: 32, height: 56, paddingHorizontal: 40, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  ctaButtonText: { color: "#1B2444", fontSize: 17, fontWeight: "700" },
  listContent: { padding: 20, gap: 16, paddingBottom: 40 },
  header: { marginBottom: 4 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerLogo: { width: 40, height: 40, borderRadius: 10 },
  greeting: { fontSize: 15 },
  userName: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5, marginTop: 2 },
  subscriptionCard: { borderRadius: 20, padding: 20, borderWidth: 1, overflow: "hidden" },
  subCardImage: { width: "100%", height: 140, borderRadius: 12, marginBottom: 12 },
  subCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  subCardTitle: { fontSize: 20, fontWeight: "700" },
  subCardYear: { fontSize: 14, color: "rgba(255,255,255,0.6)", marginTop: 4 },
  subCardFooter: { flexDirection: "row", justifyContent: "space-between", marginTop: 20 },
  subCardLabel: { fontSize: 12, color: "rgba(255,255,255,0.5)" },
  subCardAmount: { fontSize: 18, fontWeight: "700", marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 12, fontWeight: "600" },
  applicationCard: { borderRadius: 16, padding: 20, borderWidth: 1 },
  appCardTitle: { fontSize: 18, fontWeight: "700" },
  appCardRef: { fontSize: 13, marginTop: 4 },
  appCardDetail: { fontSize: 14, fontWeight: "500", marginTop: 6 },
  appCardCta: { fontSize: 14, fontWeight: "600", marginTop: 8, lineHeight: 20 },
  appCardActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  appActionBtn: { flex: 1, height: 42, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  appActionBtnText: { color: "#1B2444", fontSize: 15, fontWeight: "700" },
  appCancelBtn: { height: 42, paddingHorizontal: 20, borderRadius: 12, justifyContent: "center", alignItems: "center", borderWidth: 1.5 },
  appCancelBtnText: { fontSize: 15, fontWeight: "700" },
  applyCard: { borderRadius: 16, padding: 20, flexDirection: "row", alignItems: "center", gap: 16 },
  applyTitle: { fontSize: 18, fontWeight: "700", color: "#1B2444" },
  applySubtitle: { fontSize: 13, color: "rgba(27,36,68,0.7)", marginTop: 2 },
  quickActionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  quickAction: { width: "47%", borderRadius: 14, padding: 16, borderWidth: 1, alignItems: "center", gap: 10 },
  quickActionIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  quickActionLabel: { fontSize: 13, fontWeight: "600" },
  progressCard: { borderRadius: 16, padding: 20, borderWidth: 1 },
  progressTitle: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  progressBar: { height: 8, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 4 },
  progressLabel: { fontSize: 13, marginTop: 8 },
  sectionHeader: { fontSize: 14, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 8 },
  cancelledCard: { borderRadius: 14, padding: 16, borderWidth: 1, opacity: 0.6 },
  cancelledTitle: { fontSize: 16, fontWeight: "600" },
  cancelledRef: { fontSize: 12, marginTop: 2 },
  guestButton: { marginTop: 12, height: 56, paddingHorizontal: 40, borderRadius: 16, justifyContent: "center", alignItems: "center", borderWidth: 1.5 },
  guestButtonText: { fontSize: 17, fontWeight: "700" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center", padding: 24 },
  modalContent: { borderRadius: 20, padding: 28, alignItems: "center", gap: 12, width: "100%", maxWidth: 360, borderWidth: 1, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  modalTitle: { fontSize: 20, fontWeight: "700", marginTop: 4 },
  modalMessage: { fontSize: 15, textAlign: "center", lineHeight: 22 },
  modalActions: { flexDirection: "column", gap: 10, width: "100%", marginTop: 8 },
  modalCancelBtn: { height: 48, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  modalCancelText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  modalKeepBtn: { height: 48, borderRadius: 14, justifyContent: "center", alignItems: "center", borderWidth: 1.5 },
  modalKeepText: { fontSize: 16, fontWeight: "600" },
  howItWorksButton: { marginTop: 16, height: 50, paddingHorizontal: 28, borderRadius: 16, justifyContent: "center", alignItems: "center", borderWidth: 1.5, flexDirection: "row", gap: 8 },
  howItWorksButtonText: { fontSize: 16, fontWeight: "700" },
  signOutButton: { marginTop: 12, height: 44, paddingHorizontal: 24, borderRadius: 12, justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 8 },
  signOutButtonText: { fontSize: 14, fontWeight: "600" },
  howItWorksModal: { borderRadius: 24, padding: 28, width: "100%", maxWidth: 400, borderWidth: 1, shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 10 },
  howItWorksTitle: { fontSize: 24, fontWeight: "800", textAlign: "center", marginBottom: 20 },
  howItWorksStep: { flexDirection: "row", alignItems: "flex-start", gap: 14, marginBottom: 18 },
  stepNumber: { width: 28, height: 28, borderRadius: 14, justifyContent: "center", alignItems: "center", marginTop: 2 },
  stepNumberText: { color: "#1B2444", fontSize: 14, fontWeight: "800" },
  howItWorksText: { flex: 1, fontSize: 14, color: "rgba(255,255,255,0.85)", lineHeight: 21 },
  mileageNote: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, marginTop: 4, marginBottom: 20 },
  mileageText: { flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 18 },
  howItWorksCloseBtn: { height: 48, borderRadius: 14, justifyContent: "center", alignItems: "center", width: "100%" },
  howItWorksCloseBtnText: { color: "#1B2444", fontSize: 16, fontWeight: "700" },
});
