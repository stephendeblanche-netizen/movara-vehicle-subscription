import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  StyleSheet,
} from "react-native";

const EMPLOYMENT_TYPES = [
  { value: "employed", label: "Employed" },
  { value: "self_employed", label: "Self-Employed" },
  { value: "pensioner", label: "Pensioner" },
  { value: "unemployed", label: "Unemployed" },
];

export default function EmploymentScreen() {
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

  const updateMutation = trpc.applications.updateStep.useMutation();

  const [form, setForm] = useState({
    employmentType: "",
    employerName: "",
    monthlyIncome: "",
  });
  const [formLoaded, setFormLoaded] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (app && !formLoaded) {
      setForm({
        employmentType: app.employmentType || "",
        employerName: app.employerName || "",
        monthlyIncome: app.monthlyIncome || "",
      });
      setFormLoaded(true);
    }
  }, [app, formLoaded]);

  const validate = useCallback(() => {
    const e: Record<string, string> = {};
    if (!form.employmentType) e.employmentType = "Please select your employment status";
    if (form.employmentType === "employed" && !form.employerName.trim()) e.employerName = "Employer name is required";
    if (!form.monthlyIncome) e.monthlyIncome = "Monthly income is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [form]);

  const handleNext = useCallback(async () => {
    if (!validate() || !appId) return;
    try {
      await updateMutation.mutateAsync({
        applicationId: appId,
        step: "employment",
        data: form,
      });
      router.push(`/apply/vehicle-select?applicationId=${appId}` as any);
    } catch (err) {
      console.error("Failed to save employment:", err);
    }
  }, [form, appId, validate, updateMutation]);

  const inputStyle = (field: string) => [
    styles.input,
    { backgroundColor: colors.surface, borderColor: errors[field] ? colors.error : colors.border, color: colors.foreground },
  ];

  return (
    <ScreenContainer edges={["left", "right"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={[styles.stepIndicator, { backgroundColor: colors.accent + "15" }]}>
            <Text style={[styles.stepText, { color: colors.accent }]}>Step 3 of 5</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Employment Status</Text>
            <View style={styles.optionsGrid}>
              {EMPLOYMENT_TYPES.map((type) => (
                <Pressable
                  key={type.value}
                  onPress={() => setForm((p) => ({ ...p, employmentType: type.value }))}
                  style={({ pressed }) => [
                    styles.optionCard,
                    {
                      borderColor: form.employmentType === type.value ? colors.accent : colors.border,
                      backgroundColor: form.employmentType === type.value ? colors.accent + "15" : colors.surface,
                    },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text style={[styles.optionText, { color: form.employmentType === type.value ? colors.accent : colors.foreground }]}>
                    {type.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {errors.employmentType && <Text style={[styles.errorText, { color: colors.error }]}>{errors.employmentType}</Text>}
          </View>

          {(form.employmentType === "employed" || form.employmentType === "self_employed") && (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.foreground }]}>
                {form.employmentType === "self_employed" ? "Business Name" : "Employer Name"}
              </Text>
              <TextInput
                style={inputStyle("employerName")}
                value={form.employerName}
                onChangeText={(v) => setForm((p) => ({ ...p, employerName: v }))}
                placeholder={form.employmentType === "self_employed" ? "Your business name" : "Your employer's name"}
                placeholderTextColor={colors.muted}
                returnKeyType="next"
              />
              {errors.employerName && <Text style={[styles.errorText, { color: colors.error }]}>{errors.employerName}</Text>}
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Monthly Income (Rands)</Text>
            <TextInput
              style={inputStyle("monthlyIncome")}
              value={form.monthlyIncome}
              onChangeText={(v) => setForm((p) => ({ ...p, monthlyIncome: v.replace(/[^0-9.]/g, "") }))}
              placeholder="e.g. 15000"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />
            {errors.monthlyIncome && <Text style={[styles.errorText, { color: colors.error }]}>{errors.monthlyIncome}</Text>}
            <Text style={[styles.helperText, { color: colors.muted }]}>
              Your gross monthly income before deductions
            </Text>
          </View>

          <Pressable
            onPress={handleNext}
            disabled={updateMutation.isPending}
            style={({ pressed }) => [
              styles.nextButton,
              { backgroundColor: colors.accent },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
              updateMutation.isPending && { opacity: 0.6 },
            ]}
          >
            {updateMutation.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.nextButtonText}>Save & Continue</Text>}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 20, gap: 16, paddingBottom: 40 },
  stepIndicator: { alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 },
  stepText: { fontSize: 13, fontWeight: "700" },
  fieldGroup: { gap: 6 },
  label: { fontSize: 14, fontWeight: "600" },
  input: { height: 50, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, fontSize: 16 },
  errorText: { fontSize: 12, marginTop: 2 },
  helperText: { fontSize: 12, marginTop: 4 },
  optionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  optionCard: { paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5 },
  optionText: { fontSize: 14, fontWeight: "600" },
  nextButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center", marginTop: 8 },
  nextButtonText: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
