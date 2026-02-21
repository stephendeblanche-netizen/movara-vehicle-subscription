# DriveSubscribe — Mobile App Interface Design

## Brand Identity

**App Name:** DriveSubscribe  
**Tagline:** "Drive Now. Pay Monthly."  
**Target Audience:** Sub-prime consumers who need mobility but cannot access traditional vehicle finance.

### Color Palette

| Token | Light | Dark | Purpose |
|-------|-------|------|---------|
| `primary` | `#1A3C5E` | `#2A5C8E` | Navy blue — trust, stability, authority |
| `accent` | `#F97316` | `#FB923C` | Vibrant orange — energy, accessibility, action |
| `background` | `#F8FAFC` | `#0F172A` | Page/screen background |
| `surface` | `#FFFFFF` | `#1E293B` | Cards, modals, elevated surfaces |
| `foreground` | `#0F172A` | `#F1F5F9` | Primary text |
| `muted` | `#64748B` | `#94A3B8` | Secondary/helper text |
| `border` | `#E2E8F0` | `#334155` | Borders and dividers |
| `success` | `#16A34A` | `#4ADE80` | Approved, active states |
| `warning` | `#D97706` | `#FBBF24` | Pending, review states |
| `error` | `#DC2626` | `#F87171` | Rejected, error states |

---

## Screen List

### Onboarding / Auth
1. **Splash Screen** — App logo + tagline, auto-navigates to onboarding
2. **Onboarding 1** — "Get Mobile Without the Finance Stress" — value prop
3. **Onboarding 2** — "Simple 36-Month Subscription" — what's included
4. **Onboarding 3** — "Apply in Minutes" — how it works
5. **Login / Register Screen** — OAuth login via Manus

### Application Flow (Stepper)
6. **Application Start** — Overview of what's needed + CTA to begin
7. **Step 1: Personal Info** — Full name, ID number, date of birth, phone, email
8. **Step 2: Address Details** — Residential address, how long at address
9. **Step 3: Employment & Income** — Employment type, employer, monthly income, payslip upload
10. **Step 4: Vehicle Selection** — Browse available vehicles by category (sedan, SUV, hatchback), select preferred vehicle
11. **Step 5: Review & Submit** — Summary of all entered info + submit button
12. **Application Submitted** — Confirmation screen with reference number, next steps

### Subscription Management (Post-Approval)
13. **Dashboard (Home)** — Active subscription card, quick actions, recent activity
14. **My Vehicle** — Vehicle details, specs, current status
15. **Payments** — Payment history, upcoming payment, payment method
16. **Maintenance** — Scheduled services, log a maintenance request
17. **Insurance** — Policy details, coverage summary, claim history
18. **Documents** — Upload and view documents (ID, payslip, contract)
19. **Support** — FAQ, raise a ticket, contact details
20. **Profile / Settings** — Personal info, notification preferences, logout

---

## Primary Content and Functionality

### Dashboard (Home Tab)
- **Subscription Status Card:** Vehicle image, make/model, subscription status badge (Active/Pending/Suspended), monthly payment amount, days until next payment
- **Quick Actions Row:** Make Payment, Log Issue, View Documents, Contact Support
- **Recent Activity Feed:** Last 5 events (payment received, service booked, document uploaded)
- **Subscription Progress Bar:** Months completed out of 36

### Application Flow
- **Progress Stepper** at the top showing current step (1 of 5)
- Each step is a full-screen form with clear labels, inline validation
- "Save & Continue" button at bottom
- Back navigation to previous step
- Data persisted locally between steps (AsyncStorage)

### My Vehicle Tab
- Hero image of the vehicle
- Key specs: Make, Model, Year, Colour, Registration, VIN
- Subscription start/end date
- Odometer reading (if available)
- Condition report link

### Payments Tab
- Next payment card: amount + due date + "Pay Now" button
- Payment history list (date, amount, status)
- Payment method on file

### Maintenance Tab
- Current service schedule
- "Log a Request" button → form with issue type, description, photo upload
- History of past maintenance events

### Insurance Tab
- Policy number, insurer name, coverage type
- Coverage inclusions list
- "Log a Claim" button → form
- Claim history list

### Documents Tab
- Upload document (ID, payslip, proof of address, etc.)
- List of uploaded documents with status (Verified / Pending / Rejected)
- Download/view each document

### Support Tab
- FAQ accordion
- "Raise a Ticket" form
- Phone and email contact options

---

## Key User Flows

### Flow 1: New User Applies for a Vehicle
1. Opens app → Onboarding slides → Login
2. Home screen shows "No active subscription" → "Apply Now" CTA
3. Application Start screen → "Begin Application"
4. Step 1: Personal Info → Step 2: Address → Step 3: Employment → Step 4: Vehicle Selection → Step 5: Review
5. Submit → Confirmation screen with reference number
6. Dashboard shows "Application Pending" status

### Flow 2: Approved Subscriber Manages Subscription
1. Login → Dashboard shows active subscription card
2. Taps "Make Payment" → Payment screen → confirms payment
3. Taps "Log Issue" → Maintenance screen → fills form → submits
4. Taps "View Documents" → Documents screen → uploads new document

### Flow 3: User Checks Insurance
1. Dashboard → Insurance tab
2. Views policy details and coverage
3. Taps "Log a Claim" → fills claim form → submits

---

## Navigation Architecture

```
Root Stack
├── Onboarding (stack, shown once)
│   ├── /onboarding/1
│   ├── /onboarding/2
│   └── /onboarding/3
├── Auth
│   └── /login
├── Application (stack)
│   ├── /apply/start
│   ├── /apply/personal
│   ├── /apply/address
│   ├── /apply/employment
│   ├── /apply/vehicle
│   ├── /apply/review
│   └── /apply/submitted
└── Main Tabs (shown after login)
    ├── Home (Dashboard)
    ├── Vehicle
    ├── Payments
    ├── Maintenance
    └── More (Insurance, Documents, Support, Profile)
```

---

## Design Principles

1. **Clarity over complexity** — Sub-prime consumers may have lower digital literacy; use plain language, large touch targets (min 44pt), and clear CTAs.
2. **Trust signals** — Use navy blue and professional typography to convey reliability.
3. **Progress transparency** — Always show where the user is in any multi-step flow.
4. **Accessible forms** — Large labels, helper text, and inline validation on every input.
5. **One-handed operation** — Primary actions at the bottom of the screen; avoid top-of-screen interactions.
