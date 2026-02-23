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

const PROVINCES = ["Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape", "Free State", "Limpopo", "Mpumalanga", "North West", "Northern Cape"];

export default function AddressScreen() {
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
    streetAddress: "",
    suburb: "",
    city: "",
    province: "",
    postalCode: "",
    yearsAtAddress: "",
  });
  const [formLoaded, setFormLoaded] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (app && !formLoaded) {
      setForm({
        streetAddress: app.streetAddress || "",
        suburb: app.suburb || "",
        city: app.city || "",
        province: app.province || "",
        postalCode: app.postalCode || "",
        yearsAtAddress: app.yearsAtAddress?.toString() || "",
      });
      setFormLoaded(true);
    }
  }, [app, formLoaded]);

  // Validate a single field
  const validateField = useCallback(
    (field: string, value: string): string | null => {
      switch (field) {
        case "streetAddress":
          if (!value.trim()) return "Street address is required";
          if (value.trim().length < 5) return "Please enter a full street address";
          return null;
        case "city":
          if (!value.trim()) return "City is required";
          if (value.trim().length < 2) return "City name must be at least 2 characters";
          return null;
        case "province":
          if (!value.trim()) return "Please select a province";
          return null;
        case "postalCode":
          if (!value.trim()) return "Postal code is required";
          if (!/^\d{4}$/.test(value.trim())) return "Postal code must be exactly 4 digits";
          return null;
        case "yearsAtAddress":
          if (value.trim() && isNaN(Number(value))) return "Must be a number";
          if (value.trim() && Number(value) < 0) return "Cannot be negative";
          if (value.trim() && Number(value) > 80) return "Please enter a realistic value";
          return null;
        default:
          return null;
      }
    },
    []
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

  // Handle province selection (immediate validation)
  const handleProvinceSelect = useCallback(
    (province: string) => {
      setForm((prev) => ({ ...prev, province }));
      setTouched((prev) => ({ ...prev, province: true }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next.province;
        return next;
      });
    },
    []
  );

  // Validate all fields on submit
  const validateAll = useCallback(() => {
    const fields = ["streetAddress", "city", "province", "postalCode"];
    const newErrors: Record<string, string> = {};
    const newTouched: Record<string, boolean> = {};
    for (const field of fields) {
      newTouched[field] = true;
      const error = validateField(field, form[field as keyof typeof form]);
      if (error) newErrors[field] = error;
    }
    // Also validate optional fields if they have values
    if (form.yearsAtAddress) {
      const yearErr = validateField("yearsAtAddress", form.yearsAtAddress);
      if (yearErr) {
        newErrors.yearsAtAddress = yearErr;
        newTouched.yearsAtAddress = true;
      }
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
        step: "address",
        data: { ...form, yearsAtAddress: form.yearsAtAddress ? parseInt(form.yearsAtAddress) : null },
      });
      router.push(`/apply/employment?applicationId=${appId}` as any);
    } catch (err) {
      console.error("Failed to save address:", err);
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
            <Text style={[styles.stepText, { color: colors.accent }]}>Step 2 of 6</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Street Address <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={inputStyle("streetAddress")}
              value={form.streetAddress}
              onChangeText={(v) => handleChange("streetAddress", v)}
              onBlur={() => handleBlur("streetAddress")}
              placeholder="e.g. 123 Main Road"
              placeholderTextColor={colors.muted}
              returnKeyType="next"
            />
            {touched.streetAddress && errors.streetAddress && <Text style={[styles.errorText, { color: colors.error }]}>{errors.streetAddress}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Suburb</Text>
            <TextInput
              style={inputStyle("suburb")}
              value={form.suburb}
              onChangeText={(v) => handleChange("suburb", v)}
              onBlur={() => handleBlur("suburb")}
              placeholder="e.g. Sandton"
              placeholderTextColor={colors.muted}
              returnKeyType="next"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>City <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={inputStyle("city")}
              value={form.city}
              onChangeText={(v) => handleChange("city", v)}
              onBlur={() => handleBlur("city")}
              placeholder="e.g. Johannesburg"
              placeholderTextColor={colors.muted}
              returnKeyType="next"
            />
            {touched.city && errors.city && <Text style={[styles.errorText, { color: colors.error }]}>{errors.city}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Province <Text style={{ color: colors.error }}>*</Text></Text>
            <View style={styles.provinceGrid}>
              {PROVINCES.map((p) => (
                <Pressable
                  key={p}
                  onPress={() => handleProvinceSelect(p)}
                  style={({ pressed }) => [
                    styles.provinceChip,
                    {
                      borderColor: form.province === p ? colors.accent : touched.province && errors.province ? colors.error : colors.border,
                      backgroundColor: form.province === p ? colors.accent + "18" : "#0F1629",
                    },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text style={[styles.provinceText, { color: form.province === p ? colors.accent : colors.foreground }]}>{p}</Text>
                </Pressable>
              ))}
            </View>
            {touched.province && errors.province && <Text style={[styles.errorText, { color: colors.error }]}>{errors.province}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Postal Code <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={inputStyle("postalCode")}
              value={form.postalCode}
              onChangeText={(v) => handleChange("postalCode", v.replace(/[^0-9]/g, "").slice(0, 4))}
              onBlur={() => handleBlur("postalCode")}
              placeholder="e.g. 2196"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              maxLength={4}
              returnKeyType="next"
            />
            {touched.postalCode && errors.postalCode && <Text style={[styles.errorText, { color: colors.error }]}>{errors.postalCode}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Years at This Address</Text>
            <TextInput
              style={inputStyle("yearsAtAddress")}
              value={form.yearsAtAddress}
              onChangeText={(v) => handleChange("yearsAtAddress", v.replace(/[^0-9]/g, ""))}
              onBlur={() => handleBlur("yearsAtAddress")}
              placeholder="e.g. 3"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              returnKeyType="done"
            />
            {touched.yearsAtAddress && errors.yearsAtAddress && <Text style={[styles.errorText, { color: colors.error }]}>{errors.yearsAtAddress}</Text>}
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
  provinceGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  provinceChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  provinceText: { fontSize: 13, fontWeight: "500" },
  nextButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center", marginTop: 8 },
  nextButtonText: { color: "#1B2444", fontSize: 17, fontWeight: "700" },
});
