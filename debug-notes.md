# Guest Login Fix - RESOLVED

## Root Cause
The web platform was relying on cookie-based auth (HttpOnly cookies set by the server). 
In the iframe preview context, cross-origin cookies were not being stored by the browser.

## Fix Applied
1. Modified `lib/_core/auth.ts` to store/retrieve session tokens in localStorage on web
2. Modified `lib/_core/api.ts` to always use Bearer token auth (not just native)
3. Modified `hooks/use-auth.ts` to use token-based auth on all platforms
4. Updated login and home screens to always store the token (not just on native)

## Test Results
- Guest login: ✅ Works - "Welcome back, Demo User" shown
- Token stored in localStorage: ✅ Confirmed
- Apply flow navigation: ✅ Works - navigates to personal info form
- All 5 application steps visible: ✅ Confirmed
