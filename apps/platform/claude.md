# Askito Platform

## Overview

Askito is a B2B SaaS that converts blog traffic into sales-ready pipeline using AI-generated summaries, smart FAQs, and contextual CTAs.

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Deployment**: Cloudflare Workers via OpenNextJS
- **Runtime**: React 19

## Related Repositories

| Repo | Purpose |
|------|---------|
| `askito-platform` | This repo - the new platform app |
| `askito-website` | Marketing site (~/code/askito-website) |
| `askito-widget` | Embeddable widget for customer sites |
| `widget-public-api` | Public API serving the widget |
| `askito-content-processing` | Content processing pipeline |
| `askito-public-platform` | Legacy platform (reference only - do not copy) |

## Domain

- **Production**: app.askito.ai

## Development

```bash
npm run dev      # Local dev server
npm run deploy   # Build + deploy to Cloudflare
npm run preview  # Build + preview on Cloudflare runtime
```

## Architecture Decisions

- Fresh implementation, not a refactor of the legacy platform
- Learn from askito-public-platform but write new code

## Authentication

Uses Better Auth with:
- Google OAuth (auto-verifies email since Google already verified)
- Email/password (requires email verification via Postmark)
- Organization plugin for multi-tenant support
- Email Harmony plugin (blocks throwaway emails, normalizes addresses)
- Auto-creates default organization on user signup via database hooks

Key files:
- `src/lib/auth.ts` - Better Auth server configuration + helper functions
- `src/lib/auth-client.ts` - Client hooks (signIn, signUp, signOut, useSession)
- `src/lib/email.ts` - Postmark email service
- `src/app/api/auth/[...all]/route.ts` - Auth API handler
- `src/middleware.ts` - Route protection

Helper functions in `src/lib/auth.ts`:
- `getSession(env)` - Get current session in API routes
- `requireAuth(env)` - Require authentication, throws if not logged in
- `requireOrg(env)` - Require org membership, auto-creates if missing

Auth pages:
- `/login` - Sign in with Google or email/password
- `/signup` - Create account
- `/check-email` - Email verification notice
- `/verify-email` - Email verification callback

Protected routes redirect to `/login?callbackUrl=...`

## Onboarding Flow

New users go through onboarding after signup:

1. **Step 1: Website URL** (`/onboarding`)
   - User enters their website domain
   - Creates a widget with `wk_` prefixed ID

2. **Step 2: Installation** (`/onboarding/install`)
   - Shows embed code with platform-specific tabs (HTML, GTM, WordPress, Next.js)
   - Option to email instructions to a developer
   - Option to invite team member

Flow logic:
- After signup/login → `/auth/redirect` checks onboarding status
- If `organization.onboardingCompletedAt` is null → onboarding
- If invited user (joined existing org) → dashboard (org already set up)

Key files:
- `src/app/onboarding/page.tsx` - Step 1: Website URL
- `src/app/onboarding/install/page.tsx` - Step 2: Installation
- `src/app/auth/redirect/page.tsx` - Post-auth redirect handler
- `src/app/api/onboarding/status/route.ts` - Check onboarding status
- `src/app/api/onboarding/complete/route.ts` - Mark onboarding complete
- `src/lib/widget.ts` - Widget ID generation and domain normalization

## Widgets

Each organization has one widget (for now).

Widget embed code:
```html
<script src="https://cdn.askito.ai/askito.js" data-askito-id="wk_xxx"></script>
```

Key files:
- `src/app/api/widgets/route.ts` - Create/get widget
- `src/app/api/widgets/[id]/email-instructions/route.ts` - Email install instructions

## Database

Uses Drizzle ORM with PostgreSQL via Cloudflare Hyperdrive.

- `src/lib/db/index.ts` - Drizzle client
- `src/lib/db/schema.ts` - Tables: user, session, account, verification, organization, member, invitation, widget
- `drizzle.config.ts` - Drizzle Kit configuration

## Environment Variables

See `.dev.vars.example` for required variables:
- `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_DATABASE` - Local Postgres connection
- `BETTER_AUTH_SECRET` - Auth secret (generate with `openssl rand -base64 32`)
- `BETTER_AUTH_URL` - Base URL for auth
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` - Google OAuth credentials
- `POSTMARK_API_KEY` - For sending verification emails
