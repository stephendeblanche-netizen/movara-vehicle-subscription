# Login Flow Debug - ROOT CAUSE FOUND

## Root Cause
The cookies are **NONE** - they are not being sent from the browser at all.

The OAuth flow works:
1. User authenticates → server sets cookie on `.manus.computer` domain via 302 redirect
2. Browser receives the Set-Cookie header during the 302 redirect from `3000-xxx.us2.manus.computer`
3. Browser redirects to `8081-xxx.us2.manus.computer`
4. App loads and calls `getMe()` which fetches from `3000-xxx.us2.manus.computer/api/auth/me`
5. **But the cookie is NOT sent** with this cross-origin request

## Why cookies aren't sent
The cookie is set on domain `.manus.computer` with `sameSite: "none"` and `secure: true`.
However, the cookie is set during a **302 redirect response**. Some browsers may not store cookies
from redirect responses properly, especially when the redirect crosses origins.

Additionally, the cookie is set by the `3000-xxx` subdomain but the redirect goes to `8081-xxx`.
The fetch from `8081-xxx` to `3000-xxx` is cross-origin, and even with `credentials: "include"`,
the cookie may not be stored if it was set during a redirect.

## Solution
Instead of relying on cookies set during redirects, we should:
1. After OAuth callback, redirect to the frontend with the session token as a URL parameter
2. The frontend OAuth callback page receives the token and establishes the session cookie
   by calling POST /api/auth/session with the Bearer token
3. This ensures the cookie is set via a proper fetch response, not a redirect

This is essentially the same flow the mobile app uses but adapted for web.
