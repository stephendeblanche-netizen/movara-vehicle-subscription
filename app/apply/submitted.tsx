import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { trpc } from "@/lib/trpc";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, Text, View, StyleSheet } from "react-native";

export default function SubmittedScreen() {
  const colors = useColors();
  const params = useLocalSearchParams<{ applicationId?: string }>();
  const applicationId = params.applicationId ? Number(params.applicationId) : undefined;

  const appQuery = trpc.applications.getById.useQuery(
    { id: applicationId! },
    { enabled: !!applicationId }
  );
  const fallbackQuery = trpc.applications.get.useQuery(undefined, { enabled: !applicationId });
  const app = applicationId ? appQuery.data : fallbackQuery.data;

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={[styles.iconCircle, { backgroundColor: colors.success + "15" }]}>
            <IconSymbol name="checkmark.circle.fill" size={64} color={colors.success} />
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>Application Submitted!</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            Your application has been received. We'll review it and get back to you within 2-3 business days.
          </Text>
          {app?.referenceNumber && (
            <View style={[styles.refBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.refLabel, { color: colors.muted }]}>Reference Number</Text>
              <Text style={[styles.refValue, { color: colors.foreground }]}>{app.referenceNumber}</Text>
            </View>
          )}
        </View>

        <View style={styles.bottom}>
          <Pressable
            onPress={() => router.replace("/(tabs)" as any)}
            style={({ pressed }) => [
              styles.homeButton,
              { backgroundColor: colors.accent },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
            ]}
          >
            <Text style={styles.homeButtonText}>Go to Dashboard</Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace("/apply" as any)}
            style={({ pressed }) => [
              styles.secondaryButton,
              { borderColor: colors.accent },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
            ]}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.accent }]}>Apply for Another Vehicle</Text>
          </Pressable>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "space-between", padding: 24 },
  content: { flex: 1, justifyContent: "center", alignItems: "center", gap: 16 },
  iconCircle: { width: 120, height: 120, borderRadius: 60, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 28, fontWeight: "800", textAlign: "center" },
  subtitle: { fontSize: 15, textAlign: "center", lineHeight: 24, paddingHorizontal: 20 },
  refBox: { borderRadius: 14, padding: 20, borderWidth: 1, alignItems: "center", width: "100%", marginTop: 8 },
  refLabel: { fontSize: 13 },
  refValue: { fontSize: 24, fontWeight: "800", letterSpacing: 2, marginTop: 4 },
  bottom: { paddingBottom: 12, gap: 12 },
  homeButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  homeButtonText: { color: "#1B2444", fontSize: 17, fontWeight: "700" },
  secondaryButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center", borderWidth: 2 },
  secondaryButtonText: { fontSize: 17, fontWeight: "700" },
});
