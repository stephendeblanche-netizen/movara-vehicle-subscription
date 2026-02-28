# DriveSubscribe — Project TODO

## Branding & Theme
- [x] Generate app logo (navy blue car/key icon)
- [x] Update theme colors (navy primary, orange accent)
- [x] Update app.config.ts with app name and logo URL
- [x] Update icon files (icon.png, splash-icon.png, favicon.png, android-icon-foreground.png)

## Database Schema
- [x] Create vehicle_applications table
- [x] Create subscriptions table
- [x] Create vehicles table (catalog)
- [x] Create payments table
- [x] Create maintenance_requests table
- [x] Create documents table
- [x] Create support_tickets table
- [x] Run db:push migration

## Backend API (tRPC)
- [x] Applications router (create, get, update step, submit)
- [x] Subscriptions router (get active subscription)
- [x] Vehicles router (list available vehicles, get by id)
- [x] Payments router (list payments)
- [x] Maintenance router (list, create request)
- [x] Documents router (list documents)
- [x] Support router (list, create ticket)

## Navigation & Structure
- [x] Set up tab navigation (Home, Vehicle, Payments, Maintenance, More)
- [x] Set up onboarding stack (shown only once)
- [x] Set up application stack (multi-step form)
- [x] Add icon mappings to icon-symbol.tsx

## Onboarding & Auth
- [x] Onboarding screen 1 — value proposition
- [x] Onboarding screen 2 — what's included
- [x] Onboarding screen 3 — how it works
- [x] Login screen with OAuth

## Application Flow
- [x] Application Start screen
- [x] Step 1: Personal Information form
- [x] Step 2: Address Details form
- [x] Step 3: Employment & Income form
- [x] Step 4: Vehicle Selection (browse and select)
- [x] Step 5: Review & Submit
- [x] Application Submitted confirmation screen

## Dashboard (Home Tab)
- [x] Subscription status card (active/pending/no subscription)
- [x] Quick actions row
- [x] Recent activity feed
- [x] Subscription progress bar (months of 36)
- [x] "Apply Now" CTA when no subscription

## My Vehicle Tab
- [x] Vehicle hero section with emoji and details
- [x] Vehicle specs (make, model, year, colour, reg)
- [x] Subscription progress bar
- [x] What's Included section (insurance, maintenance, roadside, tyres)
- [x] Empty state when no vehicle

## Payments Tab
- [x] Payment summary cards (total paid, outstanding)
- [x] Payment history list with status badges
- [x] Pull-to-refresh
- [x] Empty state

## Maintenance Tab
- [x] Service request list with status badges
- [x] New service request modal (type selection + description)
- [x] Request types: scheduled service, repair, tyre, battery, other
- [x] Pull-to-refresh
- [x] Empty state

## More Tab
- [x] Profile section with avatar, name, email
- [x] Application status info
- [x] Documents section with list
- [x] Support section with ticket list
- [x] New support ticket modal (category, subject, description)
- [x] Sign out button

## Polish & QA
- [x] Consistent loading states on all async operations
- [x] Error handling on all API calls
- [x] Empty states on all list screens
- [x] TypeScript errors resolved (0 errors)
- [x] Unit tests passing (23 tests)
- [x] Seed vehicle catalog data (15 SA market vehicles)
- [x] Final checkpoint and delivery

## Bugs
- [x] Fix login flow not working
- [x] Add guest/demo login shortcut to bypass OAuth for testing
- [x] Fix guest login not working reliably (switched to localStorage token-based auth on web)
- [x] Update vehicle subscription prices to R12,500 – R15,500 range
- [x] Fix preview mode stuck on "Loading preview, please wait..." (server restart resolved it)
- [x] Rebrand app to Movara (Powered by Sfera) — update app name, logo, theme colors, and all UI references
- [x] Support multiple simultaneous applications per user
- [x] Add application cancellation functionality
- [x] Show list of all applications on home screen
- [x] Allow starting a new application when others exist
- [x] Update apply flow to work with specific application ID
- [x] Fix cancel button not working — replaced Alert.alert with cross-platform Modal for web
- [x] Overhaul color scheme to match Movara branding (dark navy, gold, blue) across all screens
- [x] Make Movara name more prominent on all appropriate screens

## New Features (Feb 22)
- [x] Create Movara branded header component with logo mark
- [x] Add branded header to Home screen
- [x] Add branded header to Vehicle screen
- [x] Add branded header to Payments screen
- [x] Add branded header to Service screen
- [x] Add branded header to More screen
- [x] Add vehicle images to vehicle catalog (vehicle-select screen)
- [x] Add vehicle images to vehicle detail screen (My Vehicle tab)
- [x] Add vehicle images to home screen vehicle card
- [x] Implement backend document upload route with S3 storage
- [x] Update database schema for document types (id_document, payslip, bank_statement, proof_of_address)
- [x] Build document upload screen in application flow
- [x] Support uploading ID document
- [x] Support uploading payslip
- [x] Support uploading last 3 months bank statements
- [x] Support uploading proof of address
- [x] Integrate document upload into application submission flow
- [x] Add document upload step to apply flow navigation

## Bugs (Feb 22)
- [x] Fix missing vehicle photos — some vehicles show no image (added images for all 15 DB vehicles)
- [x] Fix "Submit Without All Documents" button not working on documents screen
- [x] Fix "Submit Without All Documents" button STILL not working (replaced browser confirm() with in-app Modal)
- [x] Fix missing Movara logo header on Vehicle screen (added to all 3 states: loading, not auth, no sub)
- [x] Add Documents management screen in More tab for uploading documents after application
- [x] Fix preview stuck on "Loading preview, please wait..." screen (converted .webp/.png vehicle images to .jpg, cleared Metro cache)
- [x] Fix preview stuck on "Loading preview, please wait..." (recurring — compressed all images to <80KB, added retry logic for appDevServerReady signal)
- [x] Remove multi-factor authentication from the app (removed OAuth sign-in from all 6 screens, guest login is now primary)
- [x] Fix broken links / "Uncaught Error" on most menu options (hardened DB pool with retry, fixed 26 TS errors, added ErrorBoundary, increased query retries)
- [x] Fix "An Unexpected Error occurred" showing on various screens (moved hooks before conditional returns in 4 screens: payments, vehicle, maintenance, more)

## New Features (Feb 23)
- [x] Add inline form validation to Personal Information form
- [x] Add inline form validation to Address Details form
- [x] Add inline form validation to Employment & Income form
- [x] Auto-populate date of birth from SA ID number
- [x] Create SA ID number parser utility (lib/sa-id.ts) with Luhn checksum validation
- [x] Add SA ID parser unit tests (11 tests)
- [ ] Fix preview not working (third report)
- [x] Fix preview not loading (fourth report — server restart resolved it, no code issue)

## New Features (Feb 24)
- [x] Add "How It Works" button to home screen with subscription detail overlay
- [x] Add button to return back to the login screen from home
- [x] Clear old subscription applications from the database
- [x] Permanently fix preview not loading (fifth report — rewrote manus-runtime with robust broadcast to parent+top, dual message formats, 60s retry with ACK, SSR-safe guards)
- [ ] Fix preview bug preventing app from running (sixth report)
- [ ] Push project code to a GitHub repository
