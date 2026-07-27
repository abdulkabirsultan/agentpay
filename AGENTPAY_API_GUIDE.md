# AgentPay API — Postman / Curl Guide

**Base URL:** `http://localhost:5000/api`

---

## Setup

```bash
# 1. Start the server
cd "C:\Users\User\Desktop\Technology Development\Hackathons\agentpay-backend"
npm run start
```

---

## 1. Health Check

```bash
curl http://localhost:5000/api/health
```

**Expected:**
```json
{"status":"ok","timestamp":"...","service":"AgentPay","version":"1.0.0"}
```

---

## 2. Authentication

### Login as Tolu (STAFF)

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"tolu@agentpay.ng\",\"password\":\"password123\"}"
```

**Save the `accessToken`** — you'll use it as `Authorization: Bearer <token>` on all other requests.

### Login as CFO (MANAGER)

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"cfo@agentpay.ng\",\"password\":\"password123\"}"
```

### Login as Admin

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@agentpay.ng\",\"password\":\"password123\"}"
```

### Get Current User

```bash
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <token>"
```

---

## 3. AI Agent

### Parse Intent (no AI key needed — uses rule-based fallback)

```bash
curl -X POST http://localhost:5000/api/ai/parse-intent \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d "{\"message\":\"Pay Acme Supplies 250000 for delivery to GTB 0123456789\"}"
```

**Expected:**
```json
{
  "action": "pay",
  "amount": 250000,
  "currency": "NGN",
  "recipientName": "Acme Supplies",
  "recipientAccount": "0123456789",
  "recipientBankCode": "058",
  "purpose": "delivery",
  "urgency": "immediate",
  "confidence": 0.85
}
```

### Stream AI Chat (SSE)

```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d "{\"message\":\"Pay Acme Supplies 250000 for delivery\"}"
```

**Response is SSE stream:**
```
data: {"text":"I'll help you pay..."}
data: {"text":" Acme Supplies ₦250,000."}
data: [DONE]
```

---

## 4. Payments

### Create Payment from Natural Language (FULL FLOW)

```bash
curl -X POST http://localhost:5000/api/payments/intent \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d "{\"message\":\"Pay Acme Supplies 250000 for delivery to GTB 0123456789\"}"
```

**Expected (amount > ₦100k → needs approval):**
```json
{
  "id": "uuid",
  "amount": 250000,
  "currency": "NGN",
  "recipientName": "Acme Supplies",
  "recipientAccount": "0123456789",
  "recipientBankCode": "058",
  "recipientBankName": null,
  "purpose": "delivery",
  "status": "PENDING_APPROVAL",
  "approval": { "id": "approval-uuid", "status": "PENDING", ... },
  "auditLogs": [
    { "action": "INTENT_RECEIVED", ... },
    { "action": "POLICY_CHECKED", ... },
    { "action": "APPROVAL_REQUESTED", ... }
  ]
}
```

**Note:** `recipientBankName` will be `null` because Monnify verifyAccount isn't configured. The demo still works — policy check, approval routing, and audit logging all function.

### List Payments

```bash
curl "http://localhost:5000/api/payments?limit=20&offset=0" \
  -H "Authorization: Bearer <token>"
```

### Get Payment by ID

```bash
curl http://localhost:5000/api/payments/<PAYMENT_ID> \
  -H "Authorization: Bearer <token>"
```

---

## 5. Approvals

### Get Pending Approvals (as CFO/ADMIN)

```bash
curl http://localhost:5000/api/approvals/pending \
  -H "Authorization: Bearer <CFO_TOKEN>"
```

**Expected:**
```json
{
  "data": [{
    "id": "approval-uuid",
    "payment": {
      "amount": 250000,
      "recipientName": "Acme Supplies",
      "purpose": "delivery",
      "user": { "name": "Tolu Adeyemi" }
    },
    "createdAt": "..."
  }]
}
```

### Approve Payment (auto-executes disbursement)

```bash
curl -X POST http://localhost:5000/api/approvals/<APPROVAL_ID>/approve \
  -H "Authorization: Bearer <CFO_TOKEN>" \
  -H "Content-Type: application/json"
```

**Expected:**
```json
{
  "id": "approval-uuid",
  "status": "APPROVED",
  "payment": {
    "id": "payment-uuid",
    "status": "EXECUTED",
    "monnifyRef": null
  }
}
```

**Note:** `monnifyRef` will be `null` because Monnify disbursement isn't configured. The approval workflow still works end-to-end.

### Reject Payment

```bash
curl -X POST http://localhost:5000/api/approvals/<APPROVAL_ID>/reject \
  -H "Authorization: Bearer <CFO_TOKEN>" \
  -H "Content-Type: application/json" \
  -d "{\"reason\":\"Budget exceeded for this month\"}"
```

---

## 6. Audit

### Get Audit Trail for a Payment

```bash
curl http://localhost:5000/api/audit/payment/<PAYMENT_ID> \
  -H "Authorization: Bearer <token>"
```

**Expected (after full flow):**
```json
{
  "paymentId": "uuid",
  "trail": [
    { "action": "INTENT_RECEIVED", "user": { "name": "Tolu Adeyemi" }, "createdAt": "..." },
    { "action": "POLICY_CHECKED", "metadata": { "requiresApproval": true }, "createdAt": "..." },
    { "action": "APPROVAL_REQUESTED", "metadata": { "approverId": "..." }, "createdAt": "..." },
    { "action": "APPROVED", "user": { "name": "Chinedu Okoro" }, "createdAt": "..." },
    { "action": "PAYMENT_EXECUTED", "metadata": {}, "createdAt": "..." }
  ]
}
```

---

## 7. Users (Admin Only)

### List All Users

```bash
curl http://localhost:5000/api/users \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```

### Get User by ID

```bash
curl http://localhost:5000/api/users/<USER_ID> \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```

---

## Complete Demo Flow (Step by Step)

```bash
# Terminal 1: Start server
cd "C:\Users\User\Desktop\Technology Development\Hackathons\agentpay-backend"
npm run start

# Terminal 2: Run the demo

# Step 1: Login as Tolu (STAFF) — save the token
# Step 2: Create payment
curl -X POST http://localhost:5000/api/payments/intent \
  -H "Authorization: Bearer <TOLU_TOKEN>" \
  -H "Content-Type: application/json" \
  -d "{\"message\":\"Pay Acme Supplies 250000 for delivery to GTB 0123456789\"}"
# → Save the paymentId and approvalId from response

# Step 3: Login as CFO (MANAGER) — save the token
# Step 4: View pending approvals
curl http://localhost:5000/api/approvals/pending \
  -H "Authorization: Bearer <CFO_TOKEN>"

# Step 5: Approve the payment
curl -X POST http://localhost:5000/api/approvals/<APPROVAL_ID>/approve \
  -H "Authorization: Bearer <CFO_TOKEN>"

# Step 6: View payment details with full audit trail
curl http://localhost:5000/api/payments/<PAYMENT_ID> \
  -H "Authorization: Bearer <CFO_TOKEN>"

# Step 7: View audit trail separately
curl http://localhost:5000/api/audit/payment/<PAYMENT_ID> \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```

---

## Test Users

| Name | Email | Role | Password |
|------|-------|------|----------|
| Tolu Adeyemi | tolu@agentpay.ng | STAFF | password123 |
| Chinedu Okoro | cfo@agentpay.ng | MANAGER | password123 |
| Admin User | admin@agentpay.ng | ADMIN | password123 |

**Approval chain:** Tolu's manager is Chinedu (CFO). Payments > ₦100,000 auto-route to CFO for approval.

---

## Swagger UI

Once server is running: **http://localhost:5000/api/docs**
