# AgentPay Frontend — Build Prompt

Build a complete Next.js app (App Router) for **AgentPay**, an AI-powered payment orchestrator. Backend at `http://localhost:5000/api`.

## Stack
- Next.js 14+ (App Router)
- TypeScript (strict, no `any`)
- Tailwind CSS
- shadcn/ui components (use `npx shadcn@latest init` then add: button, card, input, dialog, toast, badge, table, avatar, dropdown-menu, skeleton, textarea, select)
- lucide-react for icons
- axios for HTTP

## Setup

```bash
npx create-next-app@latest agentpay-frontend --typescript --tailwind --eslint --app --src-dir
cd agentpay-frontend
npm install axios lucide-react
npx shadcn@latest init
npx shadcn@latest add button card input dialog toast badge table avatar dropdown-menu skeleton textarea select
```

---

## Pages to Build

### 1. Landing Page (`/`)
Public page. Hero section with gradient background (teal to emerald).
- **Hero:** "AI-Powered Payments for African Businesses" headline, subtitle "Tell AgentPay what you need. It understands, validates, approves, and pays.", two CTA buttons: "Get Started" → `/register`, "Sign In" → `/login`
- **Features section** (3 cards): 🤖 Natural Language Processing, 🛡️ Policy Engine, 📊 Audit Trail
- **How it works** (3 steps): 1. Type your request, 2. AI verifies + checks policy, 3. Payment executes or routes for approval
- **Footer:** "AgentPay — Financial OS for African Businesses"

### 2. Login Page (`/login`)
- Email + password form with validation
- Submit → `POST /api/auth/login` → store `accessToken` in cookie/localStorage → redirect to `/dashboard`
- Error: show inline message "Invalid email or password"
- Link: "Don't have an account? Register" → `/register`
- If already authenticated, redirect to `/dashboard`

### 3. Register Page (`/register`)
- Fields: Full name, Email, Password (min 6 chars), Role (select: STAFF/MANAGER/ADMIN), Manager ID (optional text)
- Submit → `POST /api/auth/register` → store token → redirect to `/dashboard`
- Link: "Already have an account? Sign in" → `/login`

### 4. Dashboard (`/dashboard`) — requires auth
**Layout:** Header (logo + user avatar dropdown + logout) + sidebar nav + main content

**Sidebar nav items (role-aware):**
```
🏠 Home          → /dashboard        [all roles]
💳 Payments      → /payments         [all roles]
✅ Approvals     → /approvals        [MANAGER, ADMIN only]
👥 Users         → /users            [ADMIN only]
```

**Dashboard page itself:**
Two-column layout on desktop (stacked on mobile):

**Left (chat interface):**
- Title: "AgentPay Assistant"
- Chat message list with bubbles (user = right, teal; assistant = left, gray)
- Text input with send button at bottom
- On send: `POST /api/ai/chat` with `{ message, history }` — read SSE stream via fetch reader, append text progressively with typing indicator
- After AI responds, if message was a payment intent, auto-call `POST /api/payments/intent` and render a result card inline

**Right (recent payments panel):**
- Title: "Recent Payments"
- Last 5 payments from `GET /api/payments?limit=5`
- Each card: recipient name, amount (₦ formatted), status badge (colored), date
- Click → `/payments/[id]`
- Empty state: "No payments yet. Try saying: Pay Acme Supplies 250000"

### 5. Payments List (`/payments`) — requires auth
- Header: "Payments" + filter dropdown (All / PENDING_APPROVAL / EXECUTED / REJECTED / FAILED)
- Table with columns: Date, Recipient, Amount, Status, Purpose
- Status badges:
  - `EXECUTED` → green
  - `PENDING_APPROVAL` → amber with clock
  - `REJECTED` → red
  - `FAILED` → red with X
  - `PENDING_VERIFICATION` → blue
- Pagination: Load More button (offset-based)
- Click row → `/payments/[id]`
- Empty state: "No payments found"

### 6. Payment Detail (`/payments/[id]`) — requires auth
- **Summary card:** Amount (large, ₦ formatted), recipient, bank name, account number (last 4 digits only), purpose, status badge, monnifyRef (with copy button)
- **Approval actions:** If status is `PENDING_APPROVAL` AND current user is the assigned approver, show two buttons: ✅ Approve, ❌ Reject. Reject opens a dialog with reason textarea. Calls `POST /api/approvals/[id]/approve` or `/reject`.
- **Audit timeline:** Vertical timeline of `auditLogs` in order:
  - 💬 INTENT_RECEIVED
  - ✅ ACCOUNT_VERIFIED (show bank name from metadata)
  - ❌ VERIFICATION_FAILED
  - ⚖️ POLICY_CHECKED
  - 📨 APPROVAL_REQUESTED
  - 👍 APPROVED (show approver name)
  - 👎 REJECTED (show reason)
  - 💰 PAYMENT_EXECUTED (show monnifyRef)
  - ⚠️ PAYMENT_FAILED
- Each entry: icon, action label, user name, timestamp

### 7. Approvals (`/approvals`) — MANAGER, ADMIN only
- If STAFF accesses, redirect to `/dashboard` with toast "Access denied"
- Title: "Pending Approvals"
- Cards list: each shows requester name, amount, recipient, purpose, time ago
- Two buttons per card: ✅ Approve, ❌ Reject
- Reject opens a dialog: "Reason for rejection" textarea + Confirm button
- On approve: `POST /api/approvals/[id]/approve` → remove card with fade animation → toast "Payment approved and executed"
- On reject: `POST /api/approvals/[id]/reject` with `{ reason }` → remove card → toast "Payment rejected"
- Empty state: "No pending approvals 🎉"

### 8. Users Management (`/users`) — ADMIN only
- If not ADMIN, redirect to `/dashboard` with toast
- Title: "Users"
- Table: Name, Email, Role (badge: ADMIN=red, MANAGER=amber, STAFF=blue), Manager, Created
- "Add User" button → dialog form (name, email, password, role, managerId)
- Row click: expand or dialog showing user details + edit option
- Calls: `GET /api/users`, `POST /api/users`, `PATCH /api/users/[id]`

---

## Shared Components

### Layout (`app/layout.tsx`)
- On auth pages (login, register, landing): no sidebar, full-width
- On app pages: sidebar + header + main content
- Metatags: "AgentPay — AI Payment Orchestrator"

### Auth Check
```typescript
// lib/auth.ts
// On mount: check localStorage for token, GET /api/auth/me to validate
// If invalid → clear token, redirect to /login
// If valid → store user in context
```

### API Client (`lib/api.ts`)
```typescript
import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:5000/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('accessToken');
      if (typeof window !== 'undefined') window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export default api;
```

### SSE Chat Helper
```typescript
// lib/sse.ts
export async function streamChat(
  message: string,
  history: { role: string; content: string }[],
  onChunk: (text: string) => void,
  onDone: () => void,
) {
  const res = await fetch('http://localhost:5000/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
    },
    body: JSON.stringify({ message, history }),
  });
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) { onDone(); break; }
    const text = decoder.decode(value);
    // Parse "data: {...}\n\n" lines
    for (const line of text.split('\n')) {
      if (line.startsWith('data: ') && line !== 'data: [DONE]') {
        try { onChunk(JSON.parse(line.slice(6)).text); } catch {}
      }
    }
  }
}
```

### Amount Display
```typescript
export const formatNaira = (amount: number) =>
  `₦${amount.toLocaleString('en-US')}`;
  // API returns Naira directly: 250000 = ₦250,000
```

### Bank Code Mapping
```typescript
export const BANK_CODES: Record<string, string> = {
  '058': 'GTBank',
  '044': 'Access Bank',
  '011': 'First Bank',
};
```

---

## File Structure to Generate

```
src/
├── app/
│   ├── layout.tsx              # Root layout + metadata
│   ├── page.tsx                # Landing page
│   ├── login/page.tsx          # Login
│   ├── register/page.tsx       # Register
│   ├── dashboard/page.tsx      # Chat + recent payments
│   ├── payments/page.tsx       # Payments list
│   ├── payments/[id]/page.tsx  # Payment detail + audit timeline
│   ├── approvals/page.tsx      # Approvals list (MANAGER/ADMIN)
│   ├── users/page.tsx          # Users management (ADMIN)
│   └── globals.css             # Tailwind + custom styles
├── components/
│   ├── ui/                     # shadcn/ui generated components
│   ├── landing-hero.tsx
│   ├── landing-features.tsx
│   ├── landing-how-it-works.tsx
│   ├── app-sidebar.tsx         # Sidebar nav (role-aware)
│   ├── app-header.tsx          # Top bar with user menu
│   ├── app-layout.tsx          # Sidebar + header + children
│   ├── chat-interface.tsx      # Chat messages + input
│   ├── chat-message.tsx        # Single message bubble
│   ├── recent-payments.tsx     # Right panel card list
│   ├── payment-status-badge.tsx
│   ├── audit-timeline.tsx      # Vertical timeline
│   ├── approval-card.tsx       # Card with approve/reject btns
│   └── toast-provider.tsx      # shadcn toast wrapper
├── lib/
│   ├── api.ts                  # Axios instance
│   ├── sse.ts                  # SSE chat reader
│   ├── auth.ts                 # Auth context + provider
│   ├── utils.ts                # formatNaira, BANK_CODES, etc.
│   └── types.ts                # All TypeScript interfaces
```

## Design Colors

```css
/* tailwind.config.ts overrides */
primary: { DEFAULT: '#0D9488', hover: '#0F766E' }  /* teal */
accent: '#F59E0B'  /* amber */
background: '#F9FAFB'
surface: '#FFFFFF'
text: '#111827'
muted: '#6B7280'
success: '#10B981'
warning: '#F59E0B'
error: '#EF4444'
info: '#3B82F6'
```

## Auth Flow (Context)

Wrap app pages in an AuthProvider that:
1. On mount: checks localStorage for `accessToken`
2. If found: calls `GET /api/auth/me` to validate
3. If valid: sets user in context
4. If invalid/401: clears token, shows nothing or redirects
5. Exposes: `{ user, token, login, logout, isAuthenticated, isLoading }`
6. Login: `POST /api/auth/login` → sets token + user
7. Logout: clears localStorage, redirects to `/`

## Test Users

| Name | Email | Password | Role |
|------|-------|----------|------|
| Tolu Adeyemi | tolu@agentpay.ng | password123 | STAFF |
| Chinedu Okoro | cfo@agentpay.ng | password123 | MANAGER |
| Admin | admin@agentpay.ng | password123 | ADMIN |

Tolu's manager is Chinedu (CFO). Payments > ₦100,000 go to CFO for approval.

---

## Build All Pages

Generate every file listed above. Every page must handle:
- **Loading** state (skeleton/shimmer)
- **Empty** state (helpful message)
- **Error** state (toast + retry)
- **Success** state (data rendered)

No mock data. No `any`. No skipped states. Must compile and run against `http://localhost:5000/api`.
