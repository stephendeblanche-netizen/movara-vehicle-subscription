import { Stack } from "expo-router";
import { useColors } from "@/hooks/use-colors";

export default function ApplyLayout() {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.accent,
        headerShadowVisible: false,
        headerBackTitle: "Back",
        headerTitleStyle: { color: colors.foreground },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Apply for a Vehicle" }} />
      <Stack.Screen name="personal" options={{ title: "Personal Information" }} />
      <Stack.Screen name="address" options={{ title: "Address Details" }} />
      <Stack.Screen name="employment" options={{ title: "Employment & Income" }} />
      <Stack.Screen name="vehicle-select" options={{ title: "Choose a Vehicle" }} />
      <Stack.Screen name="review" options={{ title: "Review & Submit" }} />
      <Stack.Screen name="documents" options={{ title: "Upload Documents" }} />
      <Stack.Screen name="submitted" options={{ title: "Application Submitted", headerShown: false }} />
    </Stack>
  );
}
