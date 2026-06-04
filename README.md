# Limenilla — Sweets Shop Manager

A modern, production-ready sweets shop management system built with Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, and Supabase.

## Tech Stack

- **Next.js 15** — App Router, Server Components
- **TypeScript** — Full type safety
- **Tailwind CSS** — Utility-first styling
- **shadcn/ui** — Accessible, composable UI components
- **Supabase** — Database, Auth, Storage
- **React Hook Form + Zod** — Form handling and validation
- **TanStack Table** — Powerful data tables
- **Lucide Icons** — Clean icon library

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.local.example .env.local
```

Fill in your Supabase credentials in `.env.local`.

### 3. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — it redirects to `/dashboard`.

## Project Structure

```
/app
  /（dashboard）         # Dashboard route group (layout with sidebar)
    /dashboard           # Overview page with stats
    /sweets              # Sweets product catalog
    /ingredients         # Ingredients management
    /recipes             # Recipe builder
    /inventory           # Inventory tracking
    /settings            # App settings

/components
  /ui                    # shadcn/ui primitives (Button, Card, Badge …)
  /layout                # Sidebar, Navbar, Providers, MobileSidebar
  /common                # PageContainer, PageHeader, DataTable, EmptyState …

/lib
  /supabase
    client.ts            # Browser Supabase client
    server.ts            # Server Supabase client (RSC / Server Actions)
  utils.ts               # cn(), formatCurrency(), formatDate() …

/types                   # TypeScript type definitions (mirrors DB schema)
/hooks                   # use-mobile, use-sidebar
/services                # Data-fetching functions per module
/modules                 # Barrel exports per feature domain
```

## Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only service role key |

## Architecture Decisions

- **Route groups** `(dashboard)` isolate the dashboard layout without affecting the URL path.
- **shadcn/ui** components are copied directly into `/components/ui` — no runtime dependency, full control.
- **Supabase SSR** uses `@supabase/ssr` with cookie-based sessions, compatible with Next.js 15 Server Components and Server Actions.
- **Module pattern** — each feature domain has a `/modules/<name>/index.ts` barrel that re-exports types + services, making imports clean and refactoring easy.
- **`cn()` utility** merges Tailwind classes safely with `clsx` + `tailwind-merge`.
