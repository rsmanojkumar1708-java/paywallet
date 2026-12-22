# Volt House EV Showroom

A standalone single-showroom electric scooter storefront and dealership console. The public site supports guest bookings and customer accounts. Staff can approve or decline bookings, maintain per-model stock and chassis numbers, and add showrooms for future expansion. Booking requests never collect online payment.

The starter catalog and specifications are illustrative demo data. Replace them with approved product information before public launch.

## Run locally

Use two PowerShell terminals from the repository root.

Backend:

```powershell
cd ev-scooter\backend
$env:ADMIN_USERNAME = "admin"
$env:ADMIN_PASSWORD = "choose-a-strong-local-password"
mvn spring-boot:run
```

Frontend:

```powershell
cd ev-scooter\frontend
npm install
npm run dev
```

Open `http://localhost:5174`. The backend listens on `http://localhost:18083`; the frontend proxies `/api` requests to it. Local H2 data is stored in `ev-scooter\backend\data`.

The local admin username defaults to `admin`. `ADMIN_PASSWORD` is required; the backend refuses to start without it. Use a strong secret, and do not commit it to source control.

## Main flows

- Browse live availability by showroom and filter by range or price.
- Ask the built-in Volt House assistant about catalog models, price, estimated range, current stock, showroom location, payment, and booking requests. Its intent matching and FAQ responses are local rules; it does not connect to an LLM.
- Request a showroom visit as a guest or signed-in customer.
- Register/sign in to see and cancel own bookings.
- Use `/admin` to review bookings and manage models, chassis inventory, and branches.
- Approving a booking reserves a specific available chassis unit. Pending requests reduce the bookable count so bookings cannot exceed available stock in a running application instance.
- All payment is handled in person at the showroom.

The assistant can collect booking details and submit a pending showroom booking request through the existing booking API after the customer confirms the summary. It never takes payment or claims that a purchase is confirmed. FAQ answers use catalog/branch data and a small set of approved facts; unknown policies are referred to the showroom team instead of guessed.

## API

- `GET /api/branches`, `GET /api/catalog?branchId=...`
- `POST /api/auth/register`, `POST /api/auth/login`, `DELETE /api/auth/session`
- `POST /api/bookings`, `GET /api/bookings/mine`, `POST /api/bookings/{reference}/cancel`
- `POST /api/admin/session`
- Authenticated admin endpoints: `GET /api/admin/dashboard`, `PATCH /api/admin/bookings/{id}`, `POST /api/admin/models`, `/branches`, and `/scooters`
- `GET /api/health`

## Verify

```powershell
cd ev-scooter\backend
mvn test
cd ..\frontend
npm run build
npm run test:assistant
```
