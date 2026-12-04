<<<<<<< HEAD
# PayFlow — Digital Wallet Demo Application

A complete, staged demo digital wallet application built with **Java 17 + Spring Boot 3.3** (backend) and **React 18 + Vite** (frontend). It uses an embedded H2 database (PostgreSQL compatibility mode) by default and includes a Docker Compose profile for PostgreSQL 16. The backend requires a JWT signing secret from the environment.

---

## Stage 1: Project Structure & Database Schema

```text
digital-wallet-demo/
├── README.md
├── docker-compose.yml              # Optional PostgreSQL 16 local container
├── database/
│   ├── schema.sql                  # Core tables: users, wallets, transactions
│   └── seed.sql                    # Standalone PostgreSQL reference seed
├── backend/                        # Java 17 + Spring Boot 3.3 (Maven)
│   ├── pom.xml
│   └── src/main/
│       ├── resources/
│       │   ├── application.yml     # Default H2 (PostgreSQL mode) + postgres profile
│       │   └── schema.sql
│       └── java/com/wallet/demo/
│           ├── DigitalWalletApplication.java
│           ├── config/
│           │   ├── CorsConfig.java
│           │   └── DataSeeder.java
│           ├── controller/
│           │   ├── AuthController.java
│           │   └── WalletController.java
│           ├── dto/                # Java 17 records for requests & responses
│           ├── exception/          # WalletException + GlobalExceptionHandler
│           ├── model/              # JPA entities (User, Wallet, Transaction)
│           ├── repository/         # Spring Data JPA + PESSIMISTIC_WRITE lock
│           ├── security/           # Stateless HS256 JWT TokenService
│           └── service/            # AuthService + @Transactional WalletService
└── frontend/                       # React 18 + Vite
    ├── package.json
    ├── vite.config.js              # Proxies /api -> http://localhost:8080
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api/walletApi.js
        └── components/
            ├── AuthScreen.jsx
            ├── BalanceCard.jsx
            ├── ActionModal.jsx
            └── TransactionList.jsx
```

### Database Schema Highlights (`database/schema.sql`)
- **`users`**: Stores account credentials (`password_hash` via BCrypt) and profile info.
- **`wallets`**: One-to-one with `users`, enforces `balance >= 0` at the database level using `NUMERIC(19, 2)` and includes an optimistic locking `version` column.
- **`transactions`**: Immutable double-entry ledger storing `reference_id` (unique idempotency key), `type` (`TOP_UP`, `WITHDRAWAL`, `TRANSFER_OUT`, `TRANSFER_IN`), `amount`, `balance_after`, and `counterparty_wallet_id`.

---

## Stage 2: Backend Architecture & REST API

### Key Engineering Practices Included
- **Deadlock-Free Pessimistic Locking**: `WalletService.transfer()` locks sender and recipient wallet rows (`SELECT ... FOR UPDATE`) in deterministic ascending ID order inside a `@Transactional` boundary.
- **Idempotency**: Top-ups, withdrawals, and transfers accept an `idempotencyKey` mapped to the unique `reference_id` column so accidental double-clicks do not double-charge.
- **Exact Decimal Arithmetic**: Uses `BigDecimal` with `NUMERIC(19, 2)` across entities, DTOs, and database columns.
- **Pre-Seeded Demo Accounts** (password for all: `demo123`):
  - `arjun@demo.com` — Wallet `WLT-1001` (₹24,500.00)
  - `priya@demo.com` — Wallet `WLT-1002` (₹18,250.00)
  - `karthik@demo.com` — Wallet `WLT-1003` (₹9,600.00)

### API Endpoints
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user & create wallet with ₹1,000 welcome bonus |
| `POST` | `/api/auth/login` | Public | Authenticate and receive HS256 JWT |
| `GET` | `/api/wallet/me` | Bearer | Fetch current user's wallet balance & metadata |
| `GET` | `/api/wallet/transactions` | Bearer | Fetch chronological ledger history |
| `GET` | `/api/wallet/recipients` | Bearer | List other demo wallets for quick transfers |
| `GET` | `/api/wallet/beneficiaries` | Bearer | List the current user's saved beneficiaries |
| `POST` | `/api/wallet/beneficiaries` | Bearer | Save a beneficiary (`{ name, walletNumber }`) |
| `POST` | `/api/wallet/topup` | Bearer | Add funds (`{ amount, description, idempotencyKey }`) |
| `POST` | `/api/wallet/withdraw` | Bearer | Withdraw funds (`{ amount, description, idempotencyKey }`) |
| `POST` | `/api/wallet/transfer` | Bearer | Peer-to-peer transfer (`{ recipientWalletNumber, amount, note, idempotencyKey }`) |

---

## Stage 3: React Frontend

- **One-Click Demo Login & Registration** (`AuthScreen.jsx`)
- **Wallet Balance Card** (`BalanceCard.jsx`) with INR formatting and copyable Wallet ID
- **Action Modal** (`ActionModal.jsx`) supporting Add Money, Send Money (with recipient quick picks and saved beneficiaries), and Withdraw
- **Filterable Ledger** (`TransactionList.jsx`) with All / Money In / Money Out filters and running `balanceAfter`

---

## Stage 4: Local Setup Instructions

### Prerequisites
- **Java 17+** and **Maven 3.9+**
- **Node.js 18+** and **npm 9+**
- *(Optional)* **Docker** if you want to run PostgreSQL instead of the default in-memory H2 database

### 1. Start the Backend (H2 Mode)
Set a unique JWT signing secret in your environment before starting the backend. SMTP settings are loaded from `backend/.env` when running from the backend directory; that file is ignored by Git.

PowerShell:
```powershell
$secretBytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($secretBytes)
$env:WALLET_JWT_SECRET = [Convert]::ToBase64String($secretBytes)
$rng.Dispose()
```

macOS/Linux:
```bash
export WALLET_JWT_SECRET="$(openssl rand -base64 32)"
```

```bash
cd backend
mvn spring-boot:run
```
- API runs at `http://localhost:8080`
- H2 Console available at `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:walletdb`, user: `sa`, password: *(empty)*)

*(Optional — PostgreSQL Mode)*:
```bash
export WALLET_DB_PASSWORD="choose-a-local-password"
docker compose up -d
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=postgres
```

### 2. Start the React Frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
- Open `http://localhost:5173` in your browser.
- Click **Arjun Kumar (`WLT-1001`)** on the login screen to test immediately, send money to **Priya Nair (`WLT-1002`)**, then sign out and log in as Priya to verify the incoming credit and updated balance.
- By default, the frontend uses `/api` and Vite proxies requests to `http://localhost:8080`. To use another API host, set `VITE_API_BASE_URL` to its API base URL (for example, `https://api.example.com/api`), or set `VITE_API_PROXY_TARGET` to change the Vite proxy target (for example, `http://localhost:8081`).
=======
# paywallet
>>>>>>> ddc18600fcebb7f38287ca69fb590fd278fa76a0
