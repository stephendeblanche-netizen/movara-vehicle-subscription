import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { parseSAId } from "@/lib/sa-id";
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

export default function PersonalInfoScreen() {
  const colors = useColors();
  const params = useLocalSearchParams<{ applicationId?: string }>();
  const applicationId = params.applicationId ? Number(params.applicationId) : undefined;

  const appQuery = trpc.applications.getById.useQuery(
    { id: applicationId! },
    { enabled: !!applicationId }
  );
  const fallbackQuery = trpc.applications.get.useQuery(undefined, {
    enabled: !applicationId,
  });
  const app = applicationId ? appQuery.data : fallbackQuery.data;
  const appId = app?.id;

  const updateMutation = trpc.applications.updateStep.useMutation();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    idNumber: "",
    dateOfBirth: "",
    phone: "",
    email: "",
  });
  const [formLoaded, setFormLoaded] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [idInfo, setIdInfo] = useState<string | null>(null);

  useEffect(() => {
    if (app && !formLoaded) {
      setForm({
        firstName: app.firstName || "",
        lastName: app.lastName || "",
        idNumber: app.idNumber || "",
        dateOfBirth: app.dateOfBirth || "",
        phone: app.phone || "",
        email: app.appEmail || "",
      });
      setFormLoaded(true);
    }
  }, [app, formLoaded]);

  // Auto-populate DOB when ID number changes
  useEffect(() => {
    if (form.idNumber.length === 13) {
      const parsed = parseSAId(form.idNumber);
      if (parsed) {
        setForm((p) => ({ ...p, dateOfBirth: parsed.dateOfBirth }));
        setIdInfo(
          `${parsed.gender === "male" ? "Male" : "Female"} · ${parsed.isCitizen ? "SA Citizen" : "Permanent Resident"}${!parsed.isValid ? " · Invalid checksum" : ""}`
        );
        // Clear DOB error if it was set
        setErrors((prev) => {
          const next = { ...prev };
          delete next.dateOfBirth;
          return next;
        });
      } else {
        setIdInfo(null);
      }
    } else {
      setIdInfo(null);
    }
  }, [form.idNumber]);

  // Validate a single field
  const validateField = useCallback(
    (field: string, value: string): string | null => {
      switch (field) {
        case "firstName":
          if (!value.trim()) return "First name is required";
          if (value.trim().length < 2) return "First name must be at least 2 characters";
          return null;
        case "lastName":
          if (!value.trim()) return "Last name is required";
          if (value.trim().length < 2) return "Last name must be at least 2 characters";
          return null;
        case "idNumber":
          if (!value.trim()) return "ID number is required";
          if (!/^\d+$/.test(value.replace(/\s/g, ""))) return "ID number must contain only digits";
          if (value.replace(/\s/g, "").length !== 13) return "ID number must be exactly 13 digits";
          const parsed = parseSAId(value);
          if (!parsed) return "Invalid ID number — could not parse date of birth";
          if (!parsed.isValid) return "Invalid ID number — checksum failed";
          return null;
        case "phone":
          if (!value.trim()) return "Phone number is required";
          const phoneClean = value.replace(/[\s\-()]/g, "");
          if (!/^\+?\d{10,12}$/.test(phoneClean)) return "Enter a valid SA phone number (e.g. 082 123 4567)";
          return null;
        case "email":
          if (!value.trim()) return "Email address is required";
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return "Enter a valid email address";
          return null;
        case "dateOfBirth":
          if (!value.trim()) return "Date of birth is required";
          if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value.trim())) return "Use DD/MM/YYYY format";
          return null;
        default:
          return null;
      }
    },
    []
  );

  // Handle field blur — validate on blur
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

  // Handle field change — clear error when user starts typing
  const handleChange = useCallback(
    (field: string, value: string) => {
      setForm((p) => ({ ...p, [field]: value }));
      // Clear error immediately when user types (if field was touched)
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

  // Validate all fields on submit
  const validateAll = useCallback(() => {
    const fields = ["firstName", "lastName", "idNumber", "dateOfBirth", "phone", "email"];
    const newErrors: Record<string, string> = {};
    const newTouched: Record<string, boolean> = {};
    for (const field of fields) {
      newTouched[field] = true;
      const error = validateField(field, form[field as keyof typeof form]);
      if (error) newErrors[field] = error;
    }
    setTouched(newTouched);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form, validateField]);

  const handleNext = useCallback(async () => {
    if (!validateAll() || !appId) return;
    try {
      await updateMutation.mutateAsync({
        applicationId: appId,
        step: "personal",
        data: form,
      });
      router.push(`/apply/address?applicationId=${appId}` as any);
    } catch (err) {
      console.error("Failed to save personal info:", err);
    }
  }, [form, appId, validateAll, updateMutation]);

  const inputStyle = (field: string) => [
    styles.input,
    {
      backgroundColor: "#0F1629",
      borderColor: touched[field] && errors[field] ? colors.error : touched[field] && !errors[field] ? colors.success : colors.border,
      color: colors.foreground,
    },
  ];

  return (
    <ScreenContainer edges={["left", "right"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={[styles.stepIndicator, { backgroundColor: colors.accent + "18" }]}>
            <Text style={[styles.stepText, { color: colors.accent }]}>Step 1 of 6</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>First Name <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={inputStyle("firstName")}
              value={form.firstName}
              onChangeText={(v) => handleChange("firstName", v)}
              onBlur={() => handleBlur("firstName")}
              placeholder="Enter your first name"
              placeholderTextColor={colors.muted}
              autoCapitalize="words"
              returnKeyType="next"
            />
            {touched.firstName && errors.firstName && <Text style={[styles.errorText, { color: colors.error }]}>{errors.firstName}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Last Name <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={inputStyle("lastName")}
              value={form.lastName}
              onChangeText={(v) => handleChange("lastName", v)}
              onBlur={() => handleBlur("lastName")}
              placeholder="Enter your last name"
              placeholderTextColor={colors.muted}
              autoCapitalize="words"
              returnKeyType="next"
            />
            {touched.lastName && errors.lastName && <Text style={[styles.errorText, { color: colors.error }]}>{errors.lastName}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>SA ID Number <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={inputStyle("idNumber")}
              value={form.idNumber}
              onChangeText={(v) => handleChange("idNumber", v.replace(/[^0-9]/g, "").slice(0, 13))}
              onBlur={() => handleBlur("idNumber")}
              placeholder="e.g. 9001015009087"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              maxLength={13}
              returnKeyType="next"
            />
            {touched.idNumber && errors.idNumber && <Text style={[styles.errorText, { color: colors.error }]}>{errors.idNumber}</Text>}
            {idInfo && !errors.idNumber && (
              <Text style={[styles.helperText, { color: colors.success }]}>{idInfo}</Text>
            )}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Date of Birth <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={[
                ...inputStyle("dateOfBirth"),
                idInfo ? { opacity: 0.7 } : {},
              ]}
              value={form.dateOfBirth}
              onChangeText={(v) => handleChange("dateOfBirth", v)}
              onBlur={() => handleBlur("dateOfBirth")}
              placeholder="DD/MM/YYYY"
              placeholderTextColor={colors.muted}
              editable={!idInfo}
              returnKeyType="next"
            />
            {idInfo && (
              <Text style={[styles.helperText, { color: colors.muted }]}>Auto-filled from ID number</Text>
            )}
            {touched.dateOfBirth && errors.dateOfBirth && <Text style={[styles.errorText, { color: colors.error }]}>{errors.dateOfBirth}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Phone Number <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={inputStyle("phone")}
              value={form.phone}
              onChangeText={(v) => handleChange("phone", v)}
              onBlur={() => handleBlur("phone")}
              placeholder="e.g. 082 123 4567"
              placeholderTextColor={colors.muted}
              keyboardType="phone-pad"
              returnKeyType="next"
            />
            {touched.phone && errors.phone && <Text style={[styles.errorText, { color: colors.error }]}>{errors.phone}</Text>}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.foreground }]}>Email Address <Text style={{ color: colors.error }}>*</Text></Text>
            <TextInput
              style={inputStyle("email")}
              value={form.email}
              onChangeText={(v) => handleChange("email", v)}
              onBlur={() => handleBlur("email")}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="done"
            />
            {touched.email && errors.email && <Text style={[styles.errorText, { color: colors.error }]}>{errors.email}</Text>}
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
              <ActivityIndicator color="#1B2444" />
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
  helperText: { fontSize: 12, marginTop: 4 },
  nextButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center", marginTop: 8 },
  nextButtonText: { color: "#1B2444", fontSize: 17, fontWeight: "700" },
});
