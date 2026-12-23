# KrishiHaat — Backend Server

**KrishiHaat** is a full-stack agricultural harvest marketplace and pre-order platform connecting verified farms/operators directly with buyers. This repository contains the **Express + TypeScript** backend REST API powered by **MongoDB**, **BetterAuth**, **Stripe**, and **Google Gemini AI**.

## Live Deployment

* **Live API Base URL:** https://krishihaatserver-theta.vercel.app
* **Live Client URL:** https://krishihaat-client-teal.vercel.app

## Core Features

* **Modular MVC Architecture:** Every feature is cleanly separated into `model`, `service`, `controller`, and `route` files inside `src/modules/`.
* **Authentication & Role-Based Authorization (BetterAuth):**
  * Verifies active BetterAuth sessions (`auth.api.getSession`) on protected endpoints.
  * Enforces role-based access control for **User (Buyer)**, **Operator**, and **Admin**.
* **AI Harvest Assistant (Google Gemini):**
  * Powered by `@google/genai` using the **`gemini-3.5-flash-lite`** model.
  * Injects live open harvest batches (`status: "open"`, `availableKg > 0`) from MongoDB as context alongside a strict `systemInstruction` so answers stay grounded in real inventory.
  * Cleanly modularized into `src/modules/ai/{ai.model.ts, ai.service.ts, ai.controller.ts, ai.route.ts}`.
* **Stripe Checkout Integration:** Handles secure online pre-order payments and transaction tracking.
* **CORS & Cross-Site Support:** Configured with explicit allowed origins and `credentials: true` to work seamlessly with the Next.js frontend.

## Project Structure

```text
krishihat_server/
├── src/
│   ├── config/
│   │   ├── auth.ts          # BetterAuth server configuration
│   │   └── db.ts            # MongoDB connection
│   ├── middlewares/
│   │   └── auth.middleware.ts # Session & role verification
│   ├── modules/
│   │   ├── admin/           # Admin analytics, user/crop/batch/order management
│   │   ├── ai/              # Gemini AI assistant (model, service, controller, route)
│   │   ├── batches/         # Harvest batch CRUD & listing
│   │   ├── crops/           # Crop catalog management
│   │   ├── feedback/        # Feedback & notice board
│   │   ├── operator/        # Operator dashboard & batch stats
│   │   ├── orders/          # Buyer pre-orders & status updates
│   │   ├── payments/        # Stripe checkout & payment records
│   │   └── users/           # User profile & management
│   ├── routes/
│   │   └── index.ts         # Central /api/v1 router
│   ├── app.ts               # Express app, CORS, and route registration
│   └── server.ts            # Server entry point
├── .env
├── package.json
└── tsconfig.json
```

## Main API Endpoints

All routes are mounted under `/api/v1`:

| Module | Base Route | Access | Description |
| :--- | :--- | :--- | :--- |
| **Crops** | `/api/v1/crop` | Public / Admin | Browse and manage crop categories |
| **Batches** | `/api/v1/batch` | Public / Operator | View open harvest batches and manage listings |
| **Orders** | `/api/v1/order` | Authenticated | Place pre-orders and view user/operator orders |
| **Payments** | `/api/v1/payment` | Authenticated | Stripe checkout session creation & payment history |
| **Operator** | `/api/v1/operator` | Operator | Operator dashboard overview and batch management |
| **Admin** | `/api/v1/admin` | Admin | Manage users, crops, batches, orders, and transactions |
| **Feedback** | `/api/v1/feedback` | Public / Auth | Community feedback and notice board |
| **AI Assistant** | `POST /api/v1/ai/harvest-assistant` | Public | Ask Google Gemini about live open harvest batches |

## Tech Stack & Main Packages

* **Runtime & Framework:** Node.js, Express, TypeScript
* **Database:** MongoDB (Native Driver)
* **Authentication:** BetterAuth (`better-auth`)
* **AI Integration:** Google GenAI (`@google/genai` — `gemini-3.5-flash-lite`)
* **Payments:** Stripe (`stripe`)
* **Environment Management:** `dotenv`
* **Deployment:** Vercel

## Environment Variables

Create a `.env` file in the root of `krishihat_server` with the following variables:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
BETTER_AUTH_SECRET=your_better_auth_secret
BETTER_AUTH_URL=http://localhost:5000
STRIPE_SECRET_KEY=your_stripe_secret_key
GEMINI_API_KEY=your_google_gemini_api_key
CLIENT_URL=http://localhost:3000
```

> **Important:**
> * `BETTER_AUTH_SECRET` must be **identical** to the value used in `krishihat_client`.
> * Never expose `GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `MONGODB_URI`, or `BETTER_AUTH_SECRET` in the client repository.

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run typecheck:**
   ```bash
   npm run typecheck
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   The API will run at **http://localhost:5000**.

## Related Repository

* **Client Repository:** `krishihat_client` (Next.js App Router, TypeScript, Tailwind CSS, BetterAuth, Stripe)