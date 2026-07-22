# AgentPay — AI-Powered Payment Orchestrator

AgentPay is an AI-powered Financial Operating System that enables businesses to execute payments, manage approvals, and verify transactions using natural language.

Built with **NestJS**, **Prisma** (SQLite), **Monnify**, and **Google Gemini**.

## Architecture

```
src/
├── main.ts                    # Application bootstrap
├── app.module.ts              # Root module
├── app.controller.ts          # Health check
├── config/                    # Configuration (app, monnify, gemini)
├── common/
│   ├── guards/                # JWT Auth & Roles guards
│   ├── decorators/            # @CurrentUser, @Roles decorators
│   └── filters/               # Global exception filter
├── modules/
│   ├── prisma/                # Prisma service (global)
│   ├── auth/                  # Register, Login, JWT
│   ├── users/                 # User CRUD (Admin only)
│   ├── ai-agent/              # Gemini intent parsing & chat
│   ├── payments/              # Payment orchestration + Monnify
│   ├── policy/                # Policy engine (auto-approval limits)
│   ├── approvals/             # Approval workflow
│   ├── audit/                 # Immutable audit logging
│   └── notifications/         # Notification service (stub)
└── shared/
    ├── enums/                 # UserRole, PaymentStatus, etc.
    ├── interfaces/            # TypeScript interfaces
    └── utils/                 # Helpers (reference generation)
```

## Prerequisites

- Node.js >= 20
- npm >= 9

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment variables
cp .env.example .env
# Edit .env with your actual API keys

# 3. Run database migration
npx prisma migrate dev --name init

# 4. Generate Prisma client
npx prisma generate

# 5. Seed test users
npm run db:seed

# 6. Start development server
npm run start:dev
```

## Environment Variables

See `.env.example` for all required variables:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | SQLite database path |
| `JWT_SECRET` | JWT signing secret (min 32 chars) |
| `MONNIFY_BASE_URL` | Monnify API base URL (sandbox or production) |
| `MONNIFY_API_KEY` | Monnify API key |
| `MONNIFY_SECRET_KEY` | Monnify secret key |
| `MONNIFY_CONTRACT_CODE` | Monnify contract code |
| `GEMINI_API_KEY` | Google Gemini API key |
| `PORT` | Server port (default 5000) |

## Test Users

After running `npm run db:seed`, the following users are created:

| Name | Email | Role | Password |
|------|-------|------|----------|
| Tolu Adeyemi | tolu@agentpay.ng | STAFF | password123 |
| Chinedu Okoro | cfo@agentpay.ng | MANAGER | password123 |
| Admin User | admin@agentpay.ng | ADMIN | password123 |

Tolu's manager is Chinedu (CFO), so approval requests route from Tolu → CFO.

## API Endpoints

### Authentication
- `POST /api/auth/register` — Create user account
- `POST /api/auth/login` — Login, returns JWT
- `GET /api/auth/me` — Get current user (requires JWT)

### Users (Admin only)
- `POST /api/users` — Create user
- `GET /api/users` — List all users
- `GET /api/users/:id` — Get user by ID
- `PATCH /api/users/:id` — Update user

### AI Agent
- `POST /api/ai/parse-intent` — Parse natural language → structured intent
- `POST /api/ai/chat` — Stream AI chat via SSE

### Payments
- `POST /api/payments/intent` — Create payment from natural language (full flow)
- `GET /api/payments` — List payments (paginated)
- `GET /api/payments/:id` — Get payment with audit trail + approval

### Approvals
- `GET /api/approvals/pending` — Get pending approvals (MANAGER/ADMIN)
- `POST /api/approvals/:id/approve` — Approve payment (auto-executes)
- `POST /api/approvals/:id/reject` — Reject payment

### Audit
- `GET /api/audit/payment/:paymentId` — Get audit trail for a payment

### Health
- `GET /api/health` — Health check

## Example Payment Flow

```bash
# 1. Login as Tolu
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"tolu@agentpay.ng","password":"password123"}'

# 2. Create payment intent
curl -X POST http://localhost:5000/api/payments/intent \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"message":"Pay Acme Supplies 250000 for delivery to GTB 0123456789"}'

# 3. Login as CFO and view pending approvals
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"cfo@agentpay.ng","password":"password123"}'

curl http://localhost:5000/api/approvals/pending \
  -H "Authorization: Bearer <cfo-token>"

# 4. Approve the payment
curl -X POST http://localhost:5000/api/approvals/<approval-id>/approve \
  -H "Authorization: Bearer <cfo-token>"

# 5. View payment details and audit trail
curl http://localhost:5000/api/payments/<payment-id> \
  -H "Authorization: Bearer <token>"

# 6. View audit trail
curl http://localhost:5000/api/audit/payment/<payment-id> \
  -H "Authorization: Bearer <admin-token>"
```

## Technology Stack

| Layer | Technology |
|-------|------------|
| Framework | NestJS (TypeScript) |
| Database | SQLite (Prisma ORM) |
| AI | Google Gemini 1.5 Flash (Vercel AI SDK) |
| Payments | Monnify API |
| Auth | JWT + Passport.js |
| Validation | class-validator + class-transformer |

## Verification Checklist

- [ ] `npm install` succeeds
- [ ] `npx prisma migrate dev` succeeds
- [ ] `npm run db:seed` creates 3 users
- [ ] `npm run start:dev` starts without errors
- [ ] `POST /api/auth/login` returns JWT
- [ ] `POST /api/payments/intent` with "Pay Acme Supplies 250000..." creates payment
- [ ] `GET /api/approvals/pending` shows the approval for CFO
- [ ] `POST /api/approvals/:id/approve` executes payment
- [ ] `GET /api/audit/payment/:id` returns audit trail
