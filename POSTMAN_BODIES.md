# AgentPay — Postman Request Bodies

Import these into Postman. Set `baseUrl` = `http://localhost:5000/api` and `token` variable.

---

## 1. Health

**GET** `{{baseUrl}}/health`
— No body, no auth —

---

## 2. Auth

### POST Login — Tolu (STAFF)

**URL:** `{{baseUrl}}/auth/login`
**Headers:** `Content-Type: application/json`
**Body (raw JSON):**
```json
{
  "email": "tolu@agentpay.ng",
  "password": "password123"
}
```
**Tests tab (auto-set token):**
```javascript
var jsonData = pm.response.json();
pm.environment.set('token', jsonData.accessToken);
pm.environment.set('toluId', jsonData.user.id);
```

### POST Login — CFO (MANAGER)

**URL:** `{{baseUrl}}/auth/login`
**Headers:** `Content-Type: application/json`
**Body:**
```json
{
  "email": "cfo@agentpay.ng",
  "password": "password123"
}
```
**Tests tab:**
```javascript
var jsonData = pm.response.json();
pm.environment.set('token', jsonData.accessToken);
pm.environment.set('cfoId', jsonData.user.id);
```

### POST Login — Admin

**URL:** `{{baseUrl}}/auth/login`
**Headers:** `Content-Type: application/json`
**Body:**
```json
{
  "email": "admin@agentpay.ng",
  "password": "password123"
}
```
**Tests tab:**
```javascript
var jsonData = pm.response.json();
pm.environment.set('token', jsonData.accessToken);
```

### POST Register

**URL:** `{{baseUrl}}/auth/register`
**Headers:** `Content-Type: application/json`
**Body:**
```json
{
  "email": "newuser@company.ng",
  "name": "New User",
  "password": "password123",
  "role": "STAFF",
  "managerId": "41ffc77a-2306-48eb-83d4-d022b724ad6b"
}
```

### GET /auth/me

**URL:** `{{baseUrl}}/auth/me`
**Auth:** Bearer `{{token}}`
— No body —

---

## 3. AI Agent

### POST Parse Intent

**URL:** `{{baseUrl}}/ai/parse-intent`
**Headers:** `Content-Type: application/json`
**Auth:** Bearer `{{token}}`
**Body:**
```json
{
  "message": "Pay Acme Supplies 250000 for last month's delivery to GTB 0123456789"
}
```

### POST Chat (SSE)

**URL:** `{{baseUrl}}/ai/chat`
**Headers:** `Content-Type: application/json`
**Auth:** Bearer `{{token}}`
**Body:**
```json
{
  "message": "I need to pay my supplier 250000 for delivery"
}
```
**Note:** Response is SSE stream, not JSON. In Postman, the response will show raw SSE data lines.

---

## 4. Payments

### POST Create Payment Intent (Full Flow)

**URL:** `{{baseUrl}}/payments/intent`
**Headers:** `Content-Type: application/json`
**Auth:** Bearer `{{token}}`
**Body:**
```json
{
  "message": "Pay Acme Supplies 250000 for last month's delivery to GTB 0123456789"
}
```
**Tests tab (auto-set paymentId + approvalId):**
```javascript
var jsonData = pm.response.json();
pm.environment.set('paymentId', jsonData.id);
if(jsonData.approval) {
  pm.environment.set('approvalId', jsonData.approval.id);
}
```

### GET List Payments

**URL:** `{{baseUrl}}/payments?limit=20&offset=0`
**Auth:** Bearer `{{token}}`
— No body —

### GET Payment by ID

**URL:** `{{baseUrl}}/payments/{{paymentId}}`
**Auth:** Bearer `{{token}}`
— No body —

---

## 5. Approvals

### GET Pending Approvals

**URL:** `{{baseUrl}}/approvals/pending`
**Auth:** Bearer `{{token}}`
— No body —

### POST Approve Payment

**URL:** `{{baseUrl}}/approvals/{{approvalId}}/approve`
**Headers:** `Content-Type: application/json`
**Auth:** Bearer `{{token}}`
**Body:** (empty JSON)
```json
{}
```

### POST Reject Payment

**URL:** `{{baseUrl}}/approvals/{{approvalId}}/reject`
**Headers:** `Content-Type: application/json`
**Auth:** Bearer `{{token}}`
**Body:**
```json
{
  "reason": "Budget exceeded for this month"
}
```

---

## 6. Audit

### GET Audit Trail

**URL:** `{{baseUrl}}/audit/payment/{{paymentId}}`
**Auth:** Bearer `{{token}}`
— No body —

---

## 7. Users (Admin)

### GET List Users

**URL:** `{{baseUrl}}/users`
**Auth:** Bearer `{{token}}`
— No body —

### GET User by ID

**URL:** `{{baseUrl}}/users/{{toluId}}`
**Auth:** Bearer `{{token}}`
— No body —

### POST Create User

**URL:** `{{baseUrl}}/users`
**Headers:** `Content-Type: application/json`
**Auth:** Bearer `{{token}}`
**Body:**
```json
{
  "email": "amina@agentpay.ng",
  "name": "Amina Bello",
  "password": "password123",
  "role": "STAFF",
  "managerId": "41ffc77a-2306-48eb-83d4-d022b724ad6b"
}
```

---

## Postman Environment Variables

Create a Postman Environment called `AgentPay` with these variables:

| Variable | Initial Value | How it's set |
|----------|--------------|--------------|
| `baseUrl` | `http://localhost:5000/api` | Manual |
| `token` | *(empty)* | Auto-set by Login tests |
| `toluId` | *(empty)* | Auto-set by Tolu Login test |
| `cfoId` | *(empty)* | Auto-set by CFO Login test |
| `paymentId` | *(empty)* | Auto-set by Create Payment test |
| `approvalId` | *(empty)* | Auto-set by Create Payment test |

---

## Demo Order

| # | Request | Token |
|---|---------|-------|
| 1 | GET Health | none |
| 2 | POST Login — Tolu | → sets `token` |
| 3 | POST Parse Intent | `{{token}}` |
| 4 | POST Create Payment Intent | `{{token}}` → sets `paymentId`, `approvalId` |
| 5 | POST Login — CFO | → overwrites `token` |
| 6 | GET Pending Approvals | `{{token}}` |
| 7 | POST Approve Payment | `{{token}}` |
| 8 | GET Payment by ID | `{{token}}` |
| 9 | GET Audit Trail | `{{token}}` |
