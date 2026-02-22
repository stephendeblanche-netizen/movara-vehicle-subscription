import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View, StyleSheet } from "react-native";

const STEPS = [
  { icon: "person.fill" as const, title: "Personal Information", desc: "Your name, ID number, and contact details" },
  { icon: "house.fill" as const, title: "Address Details", desc: "Your current residential address" },
  { icon: "creditcard.fill" as const, title: "Employment & Income", desc: "Employment status and monthly income" },
  { icon: "car.fill" as const, title: "Choose a Vehicle", desc: "Select your preferred vehicle" },
  { icon: "checkmark.circle.fill" as const, title: "Review & Submit", desc: "Review your application and submit" },
];

export default function ApplyStartScreen() {
  const colors = useColors();
  const { isAuthenticated } = useAuth();
  const params = useLocalSearchParams<{ applicationId?: string }>();
  const [creating, setCreating] = useState(false);

  // If we have an applicationId, we're resuming an existing draft
  const existingAppId = params.applicationId ? Number(params.applicationId) : undefined;

  const existingAppQuery = trpc.applications.getById.useQuery(
    { id: existingAppId! },
    { enabled: isAuthenticated && !!existingAppId }
  );
  const createMutation = trpc.applications.create.useMutation();
  const utils = trpc.useUtils();

  const isResumingDraft = existingAppQuery.data?.status === "draft";

  const handleStart = useCallback(async () => {
    setCreating(true);
    try {
      if (existingAppId && isResumingDraft) {
        // Resume existing draft
        router.push(`/apply/personal?applicationId=${existingAppId}` as any);
        return;
      }
      // Create a brand new application
      const result = await createMutation.mutateAsync();
      utils.applications.listAll.invalidate();
      router.push(`/apply/personal?applicationId=${result.id}` as any);
    } catch (err) {
      console.error("Failed to create application:", err);
    } finally {
      setCreating(false);
    }
  }, [existingAppId, isResumingDraft, createMutation, utils]);

  return (
    <ScreenContainer edges={["left", "right"]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.banner, { backgroundColor: colors.accent + "12" }]}>
          <IconSymbol name="car.fill" size={40} color={colors.accent} />
          <Text style={[styles.bannerTitle, { color: colors.accent }]}>
            {isResumingDraft ? "Continue Your Application" : "Your road to mobility starts here"}
          </Text>
          <Text style={[styles.bannerSubtitle, { color: colors.muted }]}>
            Apply for a 36-month vehicle subscription. Insurance, maintenance and repairs are all included in your monthly payment.
          </Text>
          {isResumingDraft && existingAppQuery.data && (
            <View style={[styles.refBadge, { backgroundColor: colors.accent + "20" }]}>
              <Text style={[styles.refBadgeText, { color: colors.accent }]}>
                Ref: {existingAppQuery.data.referenceNumber}
              </Text>
            </View>
          )}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>What you'll need</Text>

        {STEPS.map((step, i) => (
          <View key={i} style={[styles.stepRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.stepNumber, { backgroundColor: colors.accent }]}>
              <Text style={styles.stepNumberText}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepTitle, { color: colors.foreground }]}>{step.title}</Text>
              <Text style={[styles.stepDesc, { color: colors.muted }]}>{step.desc}</Text>
            </View>
          </View>
        ))}

        <View style={styles.infoBox}>
          <IconSymbol name="clock.fill" size={18} color={colors.muted} />
          <Text style={[styles.infoText, { color: colors.muted }]}>
            This takes about 5 minutes. You can save and continue later.
          </Text>
        </View>

        <Pressable
          onPress={handleStart}
          disabled={creating}
          style={({ pressed }) => [
            styles.startButton,
            { backgroundColor: colors.accent },
            pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
            creating && { opacity: 0.6 },
          ]}
        >
          {creating ? (
            <ActivityIndicator color="#1B2444" />
          ) : (
            <Text style={styles.startButtonText}>
              {isResumingDraft ? "Continue Application" : "Begin Application"}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 20, gap: 16, paddingBottom: 40 },
  banner: { borderRadius: 16, padding: 24, alignItems: "center", gap: 12 },
  bannerTitle: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  bannerSubtitle: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  refBadge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, marginTop: 4 },
  refBadgeText: { fontSize: 13, fontWeight: "700" },
  sectionTitle: { fontSize: 18, fontWeight: "700", marginTop: 8 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 14, borderBottomWidth: 0.5 },
  stepNumber: { width: 32, height: 32, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  stepNumberText: { color: "#1B2444", fontSize: 14, fontWeight: "700" },
  stepTitle: { fontSize: 15, fontWeight: "600" },
  stepDesc: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  infoBox: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  infoText: { fontSize: 13, flex: 1, lineHeight: 18 },
  startButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center", marginTop: 8 },
  startButtonText: { color: "#1B2444", fontSize: 17, fontWeight: "700" },
});
