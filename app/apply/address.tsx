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

  const validate = useCallback(() => {
    const e: Record<string, string> = {};
    if (!form.streetAddress.trim()) e.streetAddress = "Street address is required";
    if (!form.city.trim()) e.city = "City is required";
    if (!form.province.trim()) e.province = "Province is required";
    if (!form.postalCode.trim()) e.postalCode = "Postal code is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [form]);

  const handleNext = useCallback(async () => {
    if (!validate() || !appId) return;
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
            <Text style={[styles.stepText, { color: colors.accent }]}>Step 2 of 5</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Street Address</Text>
            <TextInput style={inputStyle("streetAddress")} value={form.streetAddress} onChangeText={(v) => setForm((p) => ({ ...p, streetAddress: v }))} placeholder="e.g. 123 Main Road" placeholderTextColor={colors.muted} returnKeyType="next" />
            {errors.streetAddress && <Text style={[styles.errorText, { color: colors.error }]}>{errors.streetAddress}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Suburb</Text>
            <TextInput style={inputStyle("suburb")} value={form.suburb} onChangeText={(v) => setForm((p) => ({ ...p, suburb: v }))} placeholder="e.g. Sandton" placeholderTextColor={colors.muted} returnKeyType="next" />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>City</Text>
            <TextInput style={inputStyle("city")} value={form.city} onChangeText={(v) => setForm((p) => ({ ...p, city: v }))} placeholder="e.g. Johannesburg" placeholderTextColor={colors.muted} returnKeyType="next" />
            {errors.city && <Text style={[styles.errorText, { color: colors.error }]}>{errors.city}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Province</Text>
            <View style={styles.provinceGrid}>
              {PROVINCES.map((p) => (
                <Pressable
                  key={p}
                  onPress={() => setForm((prev) => ({ ...prev, province: p }))}
                  style={({ pressed }) => [
                    styles.provinceChip,
                    { borderColor: form.province === p ? colors.accent : colors.border, backgroundColor: form.province === p ? colors.accent + "15" : colors.surface },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text style={[styles.provinceText, { color: form.province === p ? colors.accent : colors.foreground }]}>{p}</Text>
                </Pressable>
              ))}
            </View>
            {errors.province && <Text style={[styles.errorText, { color: colors.error }]}>{errors.province}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Postal Code</Text>
            <TextInput style={inputStyle("postalCode")} value={form.postalCode} onChangeText={(v) => setForm((p) => ({ ...p, postalCode: v }))} placeholder="e.g. 2196" placeholderTextColor={colors.muted} keyboardType="number-pad" returnKeyType="next" />
            {errors.postalCode && <Text style={[styles.errorText, { color: colors.error }]}>{errors.postalCode}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Years at This Address</Text>
            <TextInput style={inputStyle("yearsAtAddress")} value={form.yearsAtAddress} onChangeText={(v) => setForm((p) => ({ ...p, yearsAtAddress: v }))} placeholder="e.g. 3" placeholderTextColor={colors.muted} keyboardType="number-pad" returnKeyType="done" />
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
  provinceGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  provinceChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  provinceText: { fontSize: 13, fontWeight: "500" },
  nextButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center", marginTop: 8 },
  nextButtonText: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
