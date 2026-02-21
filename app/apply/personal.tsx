import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { router } from "expo-router";
import { useCallback, useState } from "react";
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

export default function PersonalInfoScreen() {
  const colors = useColors();
  const appQuery = trpc.applications.get.useQuery();
  const updateMutation = trpc.applications.updateStep.useMutation();

  const app = appQuery.data;
  const [form, setForm] = useState({
    firstName: app?.firstName || "",
    lastName: app?.lastName || "",
    idNumber: app?.idNumber || "",
    dateOfBirth: app?.dateOfBirth || "",
    phone: app?.phone || "",
    email: app?.appEmail || "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Update form when data loads
  if (app && !form.firstName && app.firstName) {
    setForm({
      firstName: app.firstName || "",
      lastName: app.lastName || "",
      idNumber: app.idNumber || "",
      dateOfBirth: app.dateOfBirth || "",
      phone: app.phone || "",
      email: app.appEmail || "",
    });
  }

  const validate = useCallback(() => {
    const e: Record<string, string> = {};
    if (!form.firstName.trim()) e.firstName = "First name is required";
    if (!form.lastName.trim()) e.lastName = "Last name is required";
    if (!form.idNumber.trim()) e.idNumber = "ID number is required";
    if (!form.phone.trim()) e.phone = "Phone number is required";
    if (!form.email.trim()) e.email = "Email is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [form]);

  const handleNext = useCallback(async () => {
    if (!validate() || !app) return;
    try {
      await updateMutation.mutateAsync({
        applicationId: app.id,
        step: "personal",
        data: form,
      });
      router.push("/apply/address" as any);
    } catch (err) {
      console.error("Failed to save personal info:", err);
    }
  }, [form, app, validate, updateMutation]);

  const inputStyle = (field: string) => [
    styles.input,
    { backgroundColor: colors.surface, borderColor: errors[field] ? colors.error : colors.border, color: colors.foreground },
  ];

  return (
    <ScreenContainer edges={["left", "right"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={[styles.stepIndicator, { backgroundColor: colors.accent + "15" }]}>
            <Text style={[styles.stepText, { color: colors.accent }]}>Step 1 of 5</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>First Name</Text>
            <TextInput
              style={inputStyle("firstName")}
              value={form.firstName}
              onChangeText={(v) => setForm((p) => ({ ...p, firstName: v }))}
              placeholder="Enter your first name"
              placeholderTextColor={colors.muted}
              autoCapitalize="words"
              returnKeyType="next"
            />
            {errors.firstName && <Text style={[styles.errorText, { color: colors.error }]}>{errors.firstName}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Last Name</Text>
            <TextInput
              style={inputStyle("lastName")}
              value={form.lastName}
              onChangeText={(v) => setForm((p) => ({ ...p, lastName: v }))}
              placeholder="Enter your last name"
              placeholderTextColor={colors.muted}
              autoCapitalize="words"
              returnKeyType="next"
            />
            {errors.lastName && <Text style={[styles.errorText, { color: colors.error }]}>{errors.lastName}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>ID Number</Text>
            <TextInput
              style={inputStyle("idNumber")}
              value={form.idNumber}
              onChangeText={(v) => setForm((p) => ({ ...p, idNumber: v }))}
              placeholder="e.g. 9001015009087"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              returnKeyType="next"
            />
            {errors.idNumber && <Text style={[styles.errorText, { color: colors.error }]}>{errors.idNumber}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Date of Birth</Text>
            <TextInput
              style={inputStyle("dateOfBirth")}
              value={form.dateOfBirth}
              onChangeText={(v) => setForm((p) => ({ ...p, dateOfBirth: v }))}
              placeholder="DD/MM/YYYY"
              placeholderTextColor={colors.muted}
              returnKeyType="next"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Phone Number</Text>
            <TextInput
              style={inputStyle("phone")}
              value={form.phone}
              onChangeText={(v) => setForm((p) => ({ ...p, phone: v }))}
              placeholder="e.g. 082 123 4567"
              placeholderTextColor={colors.muted}
              keyboardType="phone-pad"
              returnKeyType="next"
            />
            {errors.phone && <Text style={[styles.errorText, { color: colors.error }]}>{errors.phone}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Email Address</Text>
            <TextInput
              style={inputStyle("email")}
              value={form.email}
              onChangeText={(v) => setForm((p) => ({ ...p, email: v }))}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="done"
            />
            {errors.email && <Text style={[styles.errorText, { color: colors.error }]}>{errors.email}</Text>}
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
            {updateMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.nextButtonText}>Save & Continue</Text>
            )}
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
  nextButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center", marginTop: 8 },
  nextButtonText: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
