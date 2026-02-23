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
  const [touched, setTouched] = useState<Record<string, boolean>>({});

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

  // Validate a single field
  const validateField = useCallback(
    (field: string, value: string, currentForm?: typeof form): string | null => {
      const f = currentForm || form;
      switch (field) {
        case "employmentType":
          if (!value) return "Please select your employment status";
          return null;
        case "employerName":
          if ((f.employmentType === "employed" || f.employmentType === "self_employed") && !value.trim()) {
            return f.employmentType === "self_employed" ? "Business name is required" : "Employer name is required";
          }
          return null;
        case "monthlyIncome":
          if (!value.trim()) return "Monthly income is required";
          const amount = parseFloat(value.replace(/[^0-9.]/g, ""));
          if (isNaN(amount)) return "Enter a valid amount";
          if (amount < 0) return "Income cannot be negative";
          if (amount > 10000000) return "Please enter a realistic amount";
          return null;
        default:
          return null;
      }
    },
    [form]
  );

  // Handle field blur
  const handleBlur = useCallback(
    (field: string) => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      const error = validateField(field, form[field as keyof typeof form]);
      setErrors((prev) => {
        const next = { ...prev };
        if (error) {
          next[field] = error;
        } else {
          delete next[field];
        }
        return next;
      });
    },
    [form, validateField]
  );

  // Handle field change
  const handleChange = useCallback(
    (field: string, value: string) => {
      setForm((p) => ({ ...p, [field]: value }));
      if (touched[field] && errors[field]) {
        const error = validateField(field, value);
        setErrors((prev) => {
          const next = { ...prev };
          if (error) {
            next[field] = error;
          } else {
            delete next[field];
          }
          return next;
        });
      }
    },
    [touched, errors, validateField]
  );

  // Handle employment type selection
  const handleEmploymentSelect = useCallback(
    (value: string) => {
      const newForm = { ...form, employmentType: value };
      setForm(newForm);
      setTouched((prev) => ({ ...prev, employmentType: true }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next.employmentType;
        // Clear employer name error if switching to type that doesn't need it
        if (value !== "employed" && value !== "self_employed") {
          delete next.employerName;
        }
        return next;
      });
    },
    [form]
  );

  // Format income for display
  const formatIncome = useCallback((value: string): string => {
    const num = parseFloat(value.replace(/[^0-9.]/g, ""));
    if (isNaN(num)) return "";
    return `R ${num.toLocaleString("en-ZA")}`;
  }, []);

  // Validate all fields on submit
  const validateAll = useCallback(() => {
    const fields = ["employmentType", "monthlyIncome"];
    if (form.employmentType === "employed" || form.employmentType === "self_employed") {
      fields.push("employerName");
    }
    const newErrors: Record<string, string> = {};
    const newTouched: Record<string, boolean> = {};
    for (const field of fields) {
      newTouched[field] = true;
      const error = validateField(field, form[field as keyof typeof form], form);
      if (error) newErrors[field] = error;
    }
    setTouched((prev) => ({ ...prev, ...newTouched }));
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form, validateField]);

  const handleNext = useCallback(async () => {
    if (!validateAll() || !appId) return;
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
  }, [form, appId, validateAll, updateMutation]);

  const inputStyle = (field: string) => [
    styles.input,
    {
      backgroundColor: "#0F1629",
      borderColor: touched[field] && errors[field] ? colors.error : touched[field] && !errors[field] && form[field as keyof typeof form] ? colors.success : colors.border,
      color: colors.foreground,
    },
  ];

  return (
    <ScreenContainer edges={["left", "right"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={[styles.stepIndicator, { backgroundColor: colors.accent + "18" }]}>
            <Text style={[styles.stepText, { color: colors.accent }]}>Step 3 of 6</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Employment Status <Text style={{ color: colors.error }}>*</Text></Text>
            <View style={styles.optionsGrid}>
              {EMPLOYMENT_TYPES.map((type) => (
                <Pressable
                  key={type.value}
                  onPress={() => handleEmploymentSelect(type.value)}
                  style={({ pressed }) => [
                    styles.optionCard,
                    {
                      borderColor: form.employmentType === type.value ? colors.accent : touched.employmentType && errors.employmentType ? colors.error : colors.border,
                      backgroundColor: form.employmentType === type.value ? colors.accent + "18" : "#0F1629",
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
            {touched.employmentType && errors.employmentType && <Text style={[styles.errorText, { color: colors.error }]}>{errors.employmentType}</Text>}
          </View>

          {(form.employmentType === "employed" || form.employmentType === "self_employed") && (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.foreground }]}>
                {form.employmentType === "self_employed" ? "Business Name" : "Employer Name"} <Text style={{ color: colors.error }}>*</Text>
              </Text>
              <TextInput
                style={inputStyle("employerName")}
                value={form.employerName}
                onChangeText={(v) => handleChange("employerName", v)}
                onBlur={() => handleBlur("employerName")}
                placeholder={form.employmentType === "self_employed" ? "Your business name" : "Your employer's name"}
                placeholderTextColor={colors.muted}
                returnKeyType="next"
              />
              {touched.employerName && errors.employerName && <Text style={[styles.errorText, { color: colors.error }]}>{errors.employerName}</Text>}
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Monthly Income (Rands) <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={inputStyle("monthlyIncome")}
              value={form.monthlyIncome}
              onChangeText={(v) => handleChange("monthlyIncome", v.replace(/[^0-9.]/g, ""))}
              onBlur={() => handleBlur("monthlyIncome")}
              placeholder="e.g. 15000"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />
            {touched.monthlyIncome && errors.monthlyIncome && <Text style={[styles.errorText, { color: colors.error }]}>{errors.monthlyIncome}</Text>}
            {form.monthlyIncome && !errors.monthlyIncome && (
              <Text style={[styles.helperText, { color: colors.muted }]}>
                {formatIncome(form.monthlyIncome)} gross monthly income before deductions
              </Text>
            )}
            {!form.monthlyIncome && (
              <Text style={[styles.helperText, { color: colors.muted }]}>
                Your gross monthly income before deductions
              </Text>
            )}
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
            {updateMutation.isPending ? <ActivityIndicator color="#1B2444" /> : <Text style={styles.nextButtonText}>Save & Continue</Text>}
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
  nextButtonText: { color: "#1B2444", fontSize: 17, fontWeight: "700" },
});
