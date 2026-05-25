# CSP Portal Web App

Microsoft CSP Partner Center dashboard built with **Next.js**, **React**, **shadcn/ui**, and **PostgreSQL**.

## Round 1 Features

- Light & dark mode (Microsoft Fluent-inspired palette)
- Side navigation (Dashboard, Customers)
- Customers list — fetched from Partner Center API, displayed in a searchable/sortable table
- Customer detail page — subscriptions/licenses with profile info
- Login skipped for now (Round 2)

## Tech Stack

| Layer    | Technology                          |
| -------- | ----------------------------------- |
| Frontend | Next.js 15, React 19, shadcn/ui     |
| Styling  | Tailwind CSS v4, next-themes        |
| Backend  | Next.js API Routes                  |
| Database | PostgreSQL + Drizzle ORM (optional) |
| API      | Microsoft Partner Center REST API   |

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in your Microsoft credentials:

```bash
cp .env.example .env.local
```

| Variable               | Description                                      |
| ---------------------- | ------------------------------------------------ |
| `MS_PARTNER_TENANT_ID` | Your Azure AD tenant ID (Partner Center account) |
| `MS_CLIENT_ID`         | App registration client ID                       |
| `MS_CLIENT_SECRET`     | App registration client secret                   |
| `MS_SCOPE`             | `https://api.partnercenter.microsoft.com/.default` |
| `DATABASE_URL`         | PostgreSQL connection string (optional)          |

> **Note:** You also need to add your Partner Center account ID as a header for some operations. The tenant ID is found in Azure Portal → Microsoft Entra ID → Overview.

### 3. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 4. Database (optional)

```bash
npm run db:push
```

## API Endpoints Used

| Method | Partner Center Endpoint                              | Purpose              |
| ------ | ---------------------------------------------------- | -------------------- |
| POST   | `login.microsoftonline.com/{tenant}/oauth2/v2.0/token` | OAuth token       |
| GET    | `/v1/customers`                                      | List all customers   |
| GET    | `/v1/customers/{id}`                                 | Customer details     |
| GET    | `/v1/customers/{id}/subscriptions`                   | Licenses/subscriptions |

## Project Structure

```
src/
├── app/
│   ├── api/customers/          # API routes proxying Partner Center
│   ├── customers/              # Customers list & detail pages
│   └── page.tsx                # Dashboard
├── components/
│   ├── customers/              # Table, detail views
│   ├── layout/                 # Sidebar shell
│   └── ui/                     # shadcn components
├── lib/
│   ├── microsoft/              # Partner Center client
│   └── db/                     # Drizzle schema
└── types/                      # TypeScript interfaces
```

## Round 2 (planned)

- Login / authentication
- User management
- PostgreSQL sync & caching layer
