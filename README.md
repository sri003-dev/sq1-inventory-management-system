# StockFlow — Inventory Management System

StockFlow is a modern, full-stack inventory management SaaS application built with **Python FastAPI**, **SQLAlchemy + Supabase PostgreSQL**, and **React + Vite + TypeScript + Tailwind CSS**.

Its primary learning focus is **implementing custom authentication and role-based authorization (RBAC) from scratch**—without external auth providers.

---

## Key Features

### Authentication & Security (Built from Scratch)
- **Argon2id Password Hashing**: Passwords are hashed using `argon2-cffi` (Argon2id) and never stored in plain text.
- **Custom JWTs with PyJWT**: Short-lived access tokens (`15m`) and rotated refresh tokens (`7d` or `30d` with *Remember Me*) stored in `HttpOnly`, `SameSite`, `Secure` (in production) cookies—never in `localStorage`.
- **Refresh Token Rotation & Reuse Detection**: Refresh tokens are stored as SHA-256 hashes in PostgreSQL, rotated on every `/api/auth/refresh`, and revoked on logout. Reusing a revoked token invalidates all active sessions for that user.
- **Forgot & Reset Password via Google SMTP**: Generates cryptographically secure single-use tokens (`secrets.token_urlsafe`), stores their SHA-256 hash in PostgreSQL, and emails a reset link via Google SMTP (`smtp.gmail.com:587`).
- **Server-Side RBAC**:
  - **Authentication (`401 Unauthorized`)**: `get_current_user()` verifies the JWT cookie and loads the live user record from PostgreSQL.
  - **Authorization (`403 Forbidden`)**: `require_role("ADMIN")` / `require_role("STAFF")` enforces permissions on every endpoint. Public registration always assigns `STAFF` and ignores any client-supplied role.

### Inventory Operations
- **Role-Tailored Dashboard**: Live inventory valuation, stock health alerts, monthly Stock-In vs Stock-Out chart, category distribution chart (Admin), and quick stock actions + personal activity (Staff).
- **Products**: Search, category & stock-status filtering (`IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`), sorting, pagination, detail view, and Admin CRUD.
- **Suppliers**: Search, detail view, Admin CRUD, and referential integrity protection (cannot delete a supplier with linked products).
- **Atomic Stock Movements**: Stock-In and Stock-Out transactions use PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) to prevent negative stock and race conditions, creating an immutable audit trail.
- **User Management (Admin Only)**: Search users, view details, switch roles (`ADMIN` / `STAFF`), and activate/deactivate accounts (with self-protection so an admin cannot remove their own access).

---

## Project Structure

```text
inventory-management/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, lifespan create_all()
│   │   ├── core/                # config.py, security.py (Argon2id + PyJWT), dependencies.py (RBAC)
│   │   ├── database/            # base.py, connection.py
│   │   ├── models/              # User, RefreshToken, PasswordResetToken, Supplier, Product, StockMovement
│   │   ├── schemas/             # Pydantic validation & serialization
│   │   ├── services/            # Business logic & atomic DB transactions
│   │   ├── api/routes/          # Thin FastAPI route handlers
│   │   └── email/               # Google SMTP password reset sender
│   ├── seed.py                  # Secure initial ADMIN seed script
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/          # ui/, layout/, shared/
│   │   ├── features/            # dashboard/, products/, suppliers/, stock-movements/
│   │   ├── pages/               # Public & protected pages
│   │   ├── routes/              # ProtectedRoute & PublicOnlyRoute
│   │   ├── hooks/               # useAuth, useTheme, useToast
│   │   ├── lib/                 # Axios client with auto-refresh, formatters
│   │   └── types/
│   ├── package.json
│   └── .env.example
└── README.md
```

---

## Setup & Running Locally

### 1. Backend Setup

1. Navigate to `backend/` and create a virtual environment:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
2. Copy `.env.example` to `.env` and fill in your values:
   ```powershell
   Copy-Item .env.example .env
   ```
   - `DATABASE_URL`: Your Supabase PostgreSQL connection URI (**Supabase Dashboard → Connect → URI**).
   - `JWT_SECRET`: Generate a strong random secret:
     ```powershell
     python -c "import secrets; print(secrets.token_urlsafe(64))"
     ```
   - `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`: Your Gmail address and a 16-character **Google App Password** (requires 2-Step Verification enabled on your Google account).
   - `ADMIN_EMAIL` & `ADMIN_PASSWORD`: Credentials for the initial `ADMIN` account.
3. Seed the initial `ADMIN` user (this also creates all database tables via `create_all()`):
   ```powershell
   python seed.py
   ```
4. Start the FastAPI server:
   ```powershell
   uvicorn app.main:app --reload --port 8000
   ```
   API docs will be available at `http://localhost:8000/docs`.

### 2. Frontend Setup

1. Navigate to `frontend/` and install dependencies:
   ```powershell
   cd frontend
   npm install
   ```
2. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
3. Start the Vite development server:
   ```powershell
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.
