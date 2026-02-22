import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
  StyleSheet,
} from "react-native";

export default function ReviewScreen() {
  const colors = useColors();
  const params = useLocalSearchParams<{ applicationId?: string }>();
  const applicationId = params.applicationId ? Number(params.applicationId) : undefined;

  const appQuery = trpc.applications.getById.useQuery(
    { id: applicationId! },
    { enabled: !!applicationId }
  );
  const fallbackQuery = trpc.applications.get.useQuery(undefined, { enabled: !applicationId });
  const app = applicationId ? appQuery.data : fallbackQuery.data;
  const appId = app?.id;

  const submitMutation = trpc.applications.submit.useMutation();
  const utils = trpc.useUtils();

  const vehicle = trpc.vehicles.get.useQuery(
    { id: app?.vehicleId ?? 0 },
    { enabled: !!app?.vehicleId },
  );

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (!appId) return;
    setSubmitting(true);
    try {
      await submitMutation.mutateAsync({ applicationId: appId });
      utils.applications.listAll.invalidate();
      router.replace("/apply/submitted" as any);
    } catch (err) {
      Alert.alert("Error", "Failed to submit application. Please try again.");
      console.error("Submit error:", err);
    } finally {
      setSubmitting(false);
    }
  }, [appId, submitMutation, utils]);

  if (!app) {
    return (
      <ScreenContainer edges={["left", "right"]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  const sections = [
    {
      title: "Personal Information",
      items: [
        { label: "Name", value: `${app.firstName || "—"} ${app.lastName || ""}` },
        { label: "ID Number", value: app.idNumber || "—" },
        { label: "Date of Birth", value: app.dateOfBirth || "—" },
        { label: "Phone", value: app.phone || "—" },
        { label: "Email", value: app.appEmail || "—" },
      ],
    },
    {
      title: "Address",
      items: [
        { label: "Street", value: app.streetAddress || "—" },
        { label: "Suburb", value: app.suburb || "—" },
        { label: "City", value: app.city || "—" },
        { label: "Province", value: app.province || "—" },
        { label: "Postal Code", value: app.postalCode || "—" },
      ],
    },
    {
      title: "Employment",
      items: [
        { label: "Status", value: app.employmentType || "—" },
        { label: "Employer", value: app.employerName || "—" },
        { label: "Monthly Income", value: app.monthlyIncome ? `R${Number(app.monthlyIncome).toLocaleString()}` : "—" },
      ],
    },
  ];

  const v = vehicle.data;

  return (
    <ScreenContainer edges={["left", "right"]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.stepIndicator, { backgroundColor: colors.accent + "15" }]}>
          <Text style={[styles.stepText, { color: colors.accent }]}>Step 5 of 5 — Review</Text>
        </View>

        <View style={[styles.refBadge, { backgroundColor: colors.primary + "10" }]}>
          <Text style={[styles.refText, { color: colors.primary }]}>Ref: {app.referenceNumber}</Text>
        </View>

        {sections.map((section) => (
          <View key={section.title} style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{section.title}</Text>
            {section.items.map((item) => (
              <View key={item.label} style={[styles.row, { borderBottomColor: colors.border }]}>
                <Text style={[styles.rowLabel, { color: colors.muted }]}>{item.label}</Text>
                <Text style={[styles.rowValue, { color: colors.foreground }]}>{item.value}</Text>
              </View>
            ))}
          </View>
        ))}

        {v && (
          <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Selected Vehicle</Text>
            <View style={styles.vehicleInfo}>
              <Text style={[styles.vehicleName, { color: colors.foreground }]}>
                {v.make} {v.model}
              </Text>
              <Text style={[styles.vehicleDetails, { color: colors.muted }]}>
                {v.year} · {v.colour}
              </Text>
              <Text style={[styles.vehiclePrice, { color: colors.accent }]}>
                R{Number(v.monthlyRate).toLocaleString()}/month
              </Text>
            </View>
          </View>
        )}

        <View style={[styles.disclaimer, { backgroundColor: colors.primary + "08" }]}>
          <IconSymbol name="shield.fill" size={18} color={colors.primary} />
          <Text style={[styles.disclaimerText, { color: colors.muted }]}>
            By submitting, you confirm that all information is accurate. Your application will be reviewed and we'll contact you within 2-3 business days.
          </Text>
        </View>

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [
            styles.submitButton,
            { backgroundColor: colors.accent },
            pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
            submitting && { opacity: 0.6 },
          ]}
        >
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>Submit Application</Text>}
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  scrollContent: { padding: 20, gap: 16, paddingBottom: 40 },
  stepIndicator: { alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 },
  stepText: { fontSize: 13, fontWeight: "700" },
  refBadge: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  refText: { fontSize: 13, fontWeight: "600" },
  section: { borderRadius: 14, padding: 16, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 0.5 },
  rowLabel: { fontSize: 14 },
  rowValue: { fontSize: 14, fontWeight: "600", maxWidth: "60%", textAlign: "right" },
  vehicleInfo: { gap: 4 },
  vehicleName: { fontSize: 18, fontWeight: "700" },
  vehicleDetails: { fontSize: 14 },
  vehiclePrice: { fontSize: 20, fontWeight: "800", marginTop: 4 },
  disclaimer: { flexDirection: "row", gap: 12, padding: 16, borderRadius: 12, alignItems: "flex-start" },
  disclaimerText: { fontSize: 13, lineHeight: 20, flex: 1 },
  submitButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  submitButtonText: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
