import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { startOAuthLogin } from "@/constants/oauth";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Text, View, StyleSheet, Platform } from "react-native";
import { useAuth } from "@/hooks/use-auth";
import { IconSymbol } from "@/components/ui/icon-symbol";
import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";

export default function LoginScreen() {
  const colors = useColors();
  const { isAuthenticated, loading, refresh } = useAuth();
  const [loggingIn, setLoggingIn] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const handleLogin = useCallback(async () => {
    setLoggingIn(true);
    try {
      await startOAuthLogin();
    } catch {
      setLoggingIn(false);
    }
  }, []);

  const handleGuestLogin = useCallback(async () => {
    setGuestLoading(true);
    try {
      const result = await Api.guestLogin();
      if (result) {
        // On native, store the token in SecureStore
        if (Platform.OS !== "web") {
          await Auth.setSessionToken(result.sessionToken);
        }
        // Store user info
        if (result.user) {
          const userInfo: Auth.User = {
            id: result.user.id,
            openId: result.user.openId,
            name: result.user.name,
            email: result.user.email,
            loginMethod: result.user.loginMethod,
            lastSignedIn: new Date(result.user.lastSignedIn || Date.now()),
          };
          await Auth.setUserInfo(userInfo);
        }
        // Refresh auth state and navigate
        await refresh();
        router.replace("/(tabs)");
      } else {
        setGuestLoading(false);
      }
    } catch (err) {
      console.error("[Login] Guest login error:", err);
      setGuestLoading(false);
    }
  }, [refresh]);

  if (loading) {
    return (
      <ScreenContainer edges={["top", "bottom", "left", "right"]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (isAuthenticated) {
    router.replace("/(tabs)");
    return null;
  }

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <View style={styles.container}>
        <View style={styles.topSection}>
          <Image
            source={require("@/assets/images/icon.png")}
            style={styles.logo}
            contentFit="contain"
          />
          <Text style={[styles.title, { color: colors.foreground }]}>DriveSubscribe</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            Drive Now. Pay Monthly.
          </Text>
        </View>

        <View style={styles.features}>
          {[
            { icon: "car.fill" as const, text: "Choose from a range of quality vehicles" },
            { icon: "shield.fill" as const, text: "Insurance, maintenance & repairs included" },
            { icon: "creditcard.fill" as const, text: "Simple monthly payments over 36 months" },
          ].map((item, i) => (
            <View key={i} style={styles.featureRow}>
              <View style={[styles.featureIcon, { backgroundColor: colors.accent + "15" }]}>
                <IconSymbol name={item.icon} size={20} color={colors.accent} />
              </View>
              <Text style={[styles.featureText, { color: colors.foreground }]}>{item.text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.bottomSection}>
          <Pressable
            onPress={handleLogin}
            disabled={loggingIn || guestLoading}
            style={({ pressed }) => [
              styles.loginButton,
              { backgroundColor: colors.accent },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
              (loggingIn || guestLoading) && { opacity: 0.6 },
            ]}
          >
            {loggingIn ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginButtonText}>Sign In to Get Started</Text>
            )}
          </Pressable>

          <Pressable
            onPress={handleGuestLogin}
            disabled={loggingIn || guestLoading}
            style={({ pressed }) => [
              styles.guestButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
              (loggingIn || guestLoading) && { opacity: 0.6 },
            ]}
          >
            {guestLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text style={[styles.guestButtonText, { color: colors.primary }]}>
                Continue as Guest (Demo)
              </Text>
            )}
          </Pressable>

          <Text style={[styles.termsText, { color: colors.muted }]}>
            By signing in, you agree to our Terms of Service and Privacy Policy
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { flex: 1, paddingHorizontal: 24, justifyContent: "space-between" },
  topSection: { alignItems: "center", paddingTop: 60 },
  logo: { width: 100, height: 100, borderRadius: 24, marginBottom: 20 },
  title: { fontSize: 32, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { fontSize: 16, marginTop: 8 },
  features: { gap: 20, paddingHorizontal: 8 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  featureIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  featureText: { fontSize: 15, flex: 1, lineHeight: 22 },
  bottomSection: { paddingBottom: 20, gap: 12 },
  loginButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  loginButtonText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  guestButton: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center", borderWidth: 1.5 },
  guestButtonText: { fontSize: 17, fontWeight: "700" },
  termsText: { fontSize: 12, textAlign: "center", lineHeight: 18 },
});
