import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";
import { useCallback, useEffect, useMemo, useState } from "react";

type UseAuthOptions = {
  autoFetch?: boolean;
};

export function useAuth(options?: UseAuthOptions) {
  const { autoFetch = true } = options ?? {};
  const [user, setUser] = useState<Auth.User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchUser = useCallback(async () => {
    console.log("[useAuth] fetchUser called");
    try {
      setLoading(true);
      setError(null);

      // First check for a stored session token (works on both web and native)
      const sessionToken = await Auth.getSessionToken();

      if (sessionToken) {
        // We have a token — try to fetch user from API using Bearer auth
        console.log("[useAuth] Token found, fetching user from API...");
        const apiUser = await Api.getMe();
        if (apiUser) {
          const userInfo: Auth.User = {
            id: apiUser.id,
            openId: apiUser.openId,
            name: apiUser.name,
            email: apiUser.email,
            loginMethod: apiUser.loginMethod,
            lastSignedIn: new Date(apiUser.lastSignedIn),
          };
          setUser(userInfo);
          await Auth.setUserInfo(userInfo);
          console.log("[useAuth] User set from API:", userInfo.name);
          return;
        }

        // Token exists but API call failed — try cached user info
        const cachedUser = await Auth.getUserInfo();
        if (cachedUser) {
          console.log("[useAuth] Using cached user info:", cachedUser.name);
          setUser(cachedUser);
          return;
        }

        // Token invalid — clear it
        console.log("[useAuth] Token invalid, clearing...");
        await Auth.removeSessionToken();
        await Auth.clearUserInfo();
        setUser(null);
        return;
      }

      // No token — check for cached user info (might be from cookie-based auth)
      const cachedUser = await Auth.getUserInfo();
      if (cachedUser) {
        // Verify with API
        console.log("[useAuth] No token but cached user found, verifying with API...");
        const apiUser = await Api.getMe();
        if (apiUser) {
          const userInfo: Auth.User = {
            id: apiUser.id,
            openId: apiUser.openId,
            name: apiUser.name,
            email: apiUser.email,
            loginMethod: apiUser.loginMethod,
            lastSignedIn: new Date(apiUser.lastSignedIn),
          };
          setUser(userInfo);
          await Auth.setUserInfo(userInfo);
          console.log("[useAuth] User verified from API");
          return;
        }
      }

      // No token, no valid cached user
      console.log("[useAuth] No authenticated user found");
      setUser(null);
      await Auth.clearUserInfo();
    } catch (err) {
      const error = err instanceof Error ? err : new Error("Failed to fetch user");
      console.error("[useAuth] fetchUser error:", error);
      setError(error);
      setUser(null);
    } finally {
      setLoading(false);
      console.log("[useAuth] fetchUser completed");
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await Api.logout();
    } catch (err) {
      console.error("[Auth] Logout API call failed:", err);
    } finally {
      await Auth.removeSessionToken();
      await Auth.clearUserInfo();
      setUser(null);
      setError(null);
    }
  }, []);

  const isAuthenticated = useMemo(() => Boolean(user), [user]);

  useEffect(() => {
    console.log("[useAuth] useEffect triggered, autoFetch:", autoFetch);
    if (autoFetch) {
      // Check for cached user first for faster initial load
      Auth.getUserInfo().then((cachedUser) => {
        if (cachedUser) {
          console.log("[useAuth] Setting cached user immediately:", cachedUser.name);
          setUser(cachedUser);
          setLoading(false);
          // Then verify in background
          fetchUser();
        } else {
          fetchUser();
        }
      });
    } else {
      console.log("[useAuth] autoFetch disabled, setting loading to false");
      setLoading(false);
    }
  }, [autoFetch, fetchUser]);

  useEffect(() => {
    console.log("[useAuth] State updated:", {
      hasUser: !!user,
      loading,
      isAuthenticated,
      error: error?.message,
    });
  }, [user, loading, isAuthenticated, error]);

  return {
    user,
    loading,
    error,
    isAuthenticated,
    refresh: fetchUser,
    logout,
  };
}
