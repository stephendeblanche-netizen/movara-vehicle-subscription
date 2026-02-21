import { ThemedView } from "@/components/themed-view";
import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OAuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    code?: string;
    state?: string;
    error?: string;
    sessionToken?: string;
    user?: string;
  }>();
  const [status, setStatus] = useState<"processing" | "success" | "error">("processing");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const handleCallback = async () => {
      console.log("[OAuth] Callback handler triggered");
      console.log("[OAuth] Params received:", {
        sessionToken: params.sessionToken ? "present" : "missing",
        user: params.user ? "present" : "missing",
        code: params.code ? "present" : "missing",
        state: params.state ? "present" : "missing",
        error: params.error,
      });

      try {
        // ── Web flow: sessionToken passed as URL param from server redirect ──
        if (params.sessionToken) {
          console.log("[OAuth] Session token found in params (web callback)");

          // On web, establish the cookie on the API server domain
          // by calling POST /api/auth/session with the Bearer token.
          // This ensures the cookie is set via a proper fetch response.
          if (Platform.OS === "web") {
            console.log("[OAuth] Web: establishing session cookie via API call...");
            const established = await Api.establishSession(params.sessionToken);
            if (!established) {
              console.error("[OAuth] Failed to establish session cookie");
              setStatus("error");
              setErrorMessage("Failed to establish session. Please try again.");
              return;
            }
            console.log("[OAuth] Session cookie established successfully");
          } else {
            // Native: store token in SecureStore
            await Auth.setSessionToken(params.sessionToken);
          }

          // Decode and store user info if available
          if (params.user) {
            try {
              const userJson =
                typeof atob !== "undefined"
                  ? atob(params.user)
                  : Buffer.from(params.user, "base64").toString("utf-8");
              const userData = JSON.parse(userJson);
              const userInfo: Auth.User = {
                id: userData.id,
                openId: userData.openId,
                name: userData.name,
                email: userData.email,
                loginMethod: userData.loginMethod,
                lastSignedIn: new Date(userData.lastSignedIn || Date.now()),
              };
              await Auth.setUserInfo(userInfo);
              console.log("[OAuth] User info stored:", userInfo);
            } catch (err) {
              console.error("[OAuth] Failed to parse user data:", err);
            }
          }

          setStatus("success");
          console.log("[OAuth] Authentication successful, redirecting to home...");
          setTimeout(() => {
            router.replace("/(tabs)");
          }, 800);
          return;
        }

        // ── Error check ──
        if (params.error) {
          console.error("[OAuth] Error parameter found:", params.error);
          setStatus("error");
          setErrorMessage(params.error);
          return;
        }

        // ── Native flow: code + state → exchange for token ──
        let code = params.code ?? null;
        let state = params.state ?? null;

        // Fallback: try Linking.getInitialURL()
        if (!code || !state) {
          const initialUrl = await Linking.getInitialURL();
          if (initialUrl) {
            try {
              const urlObj = new URL(initialUrl);
              code = code || urlObj.searchParams.get("code");
              state = state || urlObj.searchParams.get("state");
            } catch {
              // ignore
            }
          }
        }

        if (!code || !state) {
          console.error("[OAuth] Missing code or state parameter");
          setStatus("error");
          setErrorMessage("Missing authentication parameters");
          return;
        }

        console.log("[OAuth] Exchanging code for session token...");
        const result = await Api.exchangeOAuthCode(code, state);

        if (result.sessionToken) {
          await Auth.setSessionToken(result.sessionToken);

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

          setStatus("success");
          setTimeout(() => {
            router.replace("/(tabs)");
          }, 800);
        } else {
          setStatus("error");
          setErrorMessage("No session token received");
        }
      } catch (error) {
        console.error("[OAuth] Callback error:", error);
        setStatus("error");
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to complete authentication",
        );
      }
    };

    handleCallback();
  }, []);

  return (
    <SafeAreaView className="flex-1" edges={["top", "bottom", "left", "right"]}>
      <ThemedView className="flex-1 items-center justify-center gap-4 p-5">
        {status === "processing" && (
          <>
            <ActivityIndicator size="large" />
            <Text className="mt-4 text-base leading-6 text-center text-foreground">
              Completing authentication...
            </Text>
          </>
        )}
        {status === "success" && (
          <>
            <Text className="text-base leading-6 text-center text-foreground">
              Authentication successful!
            </Text>
            <Text className="text-base leading-6 text-center text-foreground">
              Redirecting...
            </Text>
          </>
        )}
        {status === "error" && (
          <>
            <Text className="mb-2 text-xl font-bold leading-7 text-error">
              Authentication failed
            </Text>
            <Text className="text-base leading-6 text-center text-foreground">
              {errorMessage}
            </Text>
          </>
        )}
      </ThemedView>
    </SafeAreaView>
  );
}
