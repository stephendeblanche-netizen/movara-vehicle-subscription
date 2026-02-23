import { ScreenContainer } from "@/components/screen-container";
import { MovaraHeader } from "@/components/movara-header";
import { useAuth } from "@/hooks/use-auth";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { getVehicleImage } from "@/lib/vehicle-images";
import { Image } from "expo-image";
import { router } from "expo-router";
import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
  StyleSheet,
} from "react-native";

export default function VehicleScreen() {
  const colors = useColors();
  const { isAuthenticated, loading: authLoading, refresh } = useAuth();
  const subQuery = trpc.subscriptions.getActive.useQuery(undefined, { enabled: isAuthenticated });
  const appQuery = trpc.applications.get.useQuery(undefined, { enabled: isAuthenticated });

  const sub = subQuery.data;
  const app = appQuery.data;

  if (authLoading || subQuery.isLoading) {
    return (
      <ScreenContainer>
        <MovaraHeader compact />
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
      <ScreenContainer>
        <MovaraHeader compact />
        <View style={[styles.center, { paddingHorizontal: 24 }]}>
          <IconSymbol name="car.fill" size={48} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sign in to view your vehicle</Text>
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

  if (!sub) {
    return (
      <ScreenContainer>
        <MovaraHeader compact />
        <View style={[styles.center, { paddingHorizontal: 24 }]}>
          <IconSymbol name="car.fill" size={48} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Active Subscription</Text>
          <Text style={[styles.emptySubtitle, { color: colors.muted }]}>
            {app?.status === "submitted"
              ? "Your application is under review. We'll assign a vehicle once approved."
              : "Apply for a vehicle subscription to get started."}
          </Text>
          {(!app || app.status === "rejected") && (
            <Pressable
              onPress={() => router.push("/apply" as any)}
              style={({ pressed }) => [styles.ctaBtn, { backgroundColor: colors.accent }, pressed && { opacity: 0.9 }]}
            >
              <Text style={styles.ctaBtnText}>Apply Now</Text>
            </Pressable>
          )}
        </View>
      </ScreenContainer>
    );
  }

  const monthsCompleted = Math.max(0, Math.min(36, Math.floor((Date.now() - new Date(sub.startDate).getTime()) / (30.44 * 24 * 60 * 60 * 1000))));
  const monthsRemaining = 36 - monthsCompleted;
  const pct = Math.round((monthsCompleted / 36) * 100);

  const details = [
    { label: "Make & Model", value: `${sub.assignedMake} ${sub.assignedModel}` },
    { label: "Year", value: sub.assignedYear?.toString() || "—" },
    { label: "Colour", value: sub.assignedColour || "—" },
    { label: "Registration", value: sub.registrationNumber || "Pending" },
    { label: "Monthly Payment", value: `R${Number(sub.monthlyPayment).toLocaleString()}` },
    { label: "Start Date", value: new Date(sub.startDate).toLocaleDateString("en-ZA") },
    { label: "End Date", value: new Date(sub.endDate).toLocaleDateString("en-ZA") },
    { label: "Status", value: sub.status.charAt(0).toUpperCase() + sub.status.slice(1) },
  ];

  const inclusions = [
    { icon: "shield.fill" as const, title: "Comprehensive Insurance", desc: "Full cover for your vehicle" },
    { icon: "wrench.fill" as const, title: "Maintenance & Servicing", desc: "All scheduled services included" },
    { icon: "car.fill" as const, title: "Roadside Assistance", desc: "24/7 breakdown support" },
    { icon: "checkmark.circle.fill" as const, title: "Tyre Replacement", desc: "Wear and tear covered" },
  ];

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <MovaraHeader compact />
        <Text style={[styles.pageTitle, { color: colors.foreground, paddingHorizontal: 20 }]}>My Vehicle</Text>

        <View style={[styles.vehicleHero, { backgroundColor: '#243060' }]}>
          {(() => {
            const img = getVehicleImage(sub.assignedMake || "", sub.assignedModel || "", sub.assignedColour || "");
            return img ? (
              <Image source={img} style={styles.heroImage} contentFit="cover" />
            ) : (
              <IconSymbol name="car.fill" size={56} color={colors.accent} />
            );
          })()}
          <Text style={styles.heroName}>{sub.assignedMake} {sub.assignedModel}</Text>
          <Text style={styles.heroYear}>{sub.assignedYear} · {sub.assignedColour}</Text>
        </View>

        <View style={[styles.progressCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Subscription Progress</Text>
          <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
            <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.accent }]} />
          </View>
          <View style={styles.progressStats}>
            <View>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>{monthsCompleted}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Completed</Text>
            </View>
            <View style={{ alignItems: "center" }}>
              <Text style={[styles.statNumber, { color: colors.accent }]}>{pct}%</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Progress</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={[styles.statNumber, { color: colors.foreground }]}>{monthsRemaining}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Remaining</Text>
            </View>
          </View>
        </View>

        <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Vehicle Details</Text>
          {details.map((d) => (
            <View key={d.label} style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.muted }]}>{d.label}</Text>
              <Text style={[styles.detailValue, { color: colors.foreground }]}>{d.value}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.inclusionsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>What's Included</Text>
          {inclusions.map((inc) => (
            <View key={inc.title} style={styles.inclusionRow}>
              <View style={[styles.inclusionIcon, { backgroundColor: colors.accent + "15" }]}>
                <IconSymbol name={inc.icon} size={20} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.inclusionTitle, { color: colors.foreground }]}>{inc.title}</Text>
                <Text style={[styles.inclusionDesc, { color: colors.muted }]}>{inc.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 16 },
  emptyTitle: { fontSize: 20, fontWeight: "700" },
  emptySubtitle: { fontSize: 14, textAlign: "center", lineHeight: 22, paddingHorizontal: 30 },
  ctaBtn: { height: 48, paddingHorizontal: 32, borderRadius: 14, justifyContent: "center", alignItems: "center", marginTop: 8 },
  ctaBtnText: { color: "#1B2444", fontSize: 16, fontWeight: "700" },
  scrollContent: { padding: 20, gap: 16, paddingBottom: 40 },
  pageTitle: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  vehicleHero: { borderRadius: 20, padding: 24, alignItems: "center", gap: 8, overflow: "hidden" },
  heroImage: { width: "100%", height: 180, borderRadius: 12 },
  heroName: { fontSize: 22, fontWeight: "800", color: "#fff" },
  heroYear: { fontSize: 14, color: "rgba(255,255,255,0.7)" },
  progressCard: { borderRadius: 16, padding: 20, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  progressBar: { height: 8, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 4 },
  progressStats: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  statNumber: { fontSize: 20, fontWeight: "800" },
  statLabel: { fontSize: 12, marginTop: 2 },
  detailsCard: { borderRadius: 16, padding: 20, borderWidth: 1 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 0.5 },
  detailLabel: { fontSize: 14 },
  detailValue: { fontSize: 14, fontWeight: "600" },
  inclusionsCard: { borderRadius: 16, padding: 20, borderWidth: 1 },
  inclusionRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10 },
  inclusionIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  inclusionTitle: { fontSize: 14, fontWeight: "600" },
  inclusionDesc: { fontSize: 12, marginTop: 2 },
});
