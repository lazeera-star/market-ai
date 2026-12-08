# MarketMate AI

A high-contrast dark marketing studio built for Indian small businesses—cafés, neighborhood shops, bakeries, and home kitchens—combining a persistent SQLite workspace, Gemini-powered English and Hinglish content generation, Chart.js analytics, and result-driven campaign optimization.

## User Review & Critical Decisions

> [!IMPORTANT]
> The plan below incorporates all four choices confirmed during clarification and prepares the full seven-feature build for immediate execution upon approval.

- **Runtime Stack**: Express, SQLite, and React running as a live preview application on port 3000, using Chart.js for interactive analytics, server-side Gemini API integration, and automated backend/API tests.
- **Visual Direction**: Bold, high-contrast dark studio workspace with sharp hairline borders, tabular numerals, and accessible WCAG AA contrast.
- **Language & Channel Priority**: Native support for English and natural Hinglish copy tailored primarily for WhatsApp broadcasts and Instagram posts/reels.
- **Execution Scope**: All seven required features built together in a cohesive, end-to-end implementation once this plan is approved.

---

## 1. Overview & Core Concept

- **What It Does**: MarketMate AI acts as a practical marketing co-pilot for small business owners in India. From a single business profile, owners can segment local customer groups, generate ready-to-send WhatsApp and Instagram promos in English or Hinglish, design festival and weekday campaigns, craft margin-safe discount offers, log campaign outcomes, visualize channel ROI in Chart.js, and receive AI-backed improvement recommendations based on actual campaign results.
- **Target Audience / Persona**: Independent café owners, home bakers, kirana/specialty store owners, and boutique founders across Indian cities who manage marketing directly from their shop counter or laptop without a dedicated agency.
- **Key Value**: Connects the entire marketing loop in one place—profile context informs generated copy and offers, campaigns tie directly to customer segments, and logged performance metrics feed directly back into AI improvement advice.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **First-Launch & Business Profile**: Opens directly into the studio overview pre-seeded with a realistic Indian café sample profile (editable anytime) alongside an interactive Business Profile workspace where owners customize business name, category, city/locality, signature products, average order value (₹), brand voice, and primary marketing channels.
  2. **Promo & Caption Studio (WhatsApp & Instagram)**: Select channel (WhatsApp Broadcast, Instagram Post, Instagram Reel/Story), language (`English`, `Hinglish`, or `Bilingual Mix`), tone, and target customer group; generate structured variations with hook, body copy, CTA, and local hashtags, then copy in one click or save to the promo library.
  3. **Campaign Planner & Offer Lab**: Generate multi-day campaign ideas (e.g., Monsoon Chai Hour, Diwali Hamper Pre-Order, Weekend Family Combo) and margin-aware discount offers (`% Off`, `Combo`, `BOGO`, `Loyalty Punch`), then activate or log results on any campaign.
  4. **Customer Groups**: Manage local audience segments (size, average ticket in ₹, preferred channel, visit cadence) with inline create/edit/delete and quick-launch buttons to generate promos or offers specifically for that group.
  5. **Analytics & Result-Driven Improvements**: View interactive Chart.js visualizations (Channel Revenue & Reach comparison, Campaign ROI Trend, Offer Redemption breakdown) plus a compact campaign performance ledger. Clicking **Analyze & Improve** on any completed or active campaign sends its real metrics (spend, reach, clicks, redemptions, revenue in ₹) to Gemini to produce specific, actionable improvement steps.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Bold, high-contrast dark studio workspace—focused, uncluttered, and utilitarian like a modern creative console.
  - *Color Palette & Mood*:
    - `--background` (60% canvas): `#09090B` deep obsidian charcoal
    - `--surface` (30% structural): `#12141A` elevated slate cards with `1px` hairline borders (`#222632`) and `#1A1D26` active row states
    - `--foreground`: `#F4F4F5` primary text (`>14:1` contrast) and `#A1A1AA` muted metadata
    - `--primary` (10% accent): `#F59E0B` warm saffron-amber reserved strictly for primary CTAs, active navigation indicators, and key highlights (paired with `#09090B` dark button text for crisp WCAG AA legibility)
    - Semantic data states (always paired with explicit text labels): `#10B981` (Strong / Positive ROI), `#F59E0B` (Needs Tuning / Moderate), `#EF4444` (Underperforming / Alert)
  - *Typography & Hierarchy*: `Plus Jakarta Sans` for crisp display headings and navigation, `DM Sans` for readable dense UI copy, and `JetBrains Mono` with `tabular-nums` for all ₹ currency figures, conversion percentages, and ledger columns.
  - *Component Styling & Layout*: Fixed `240px` left workspace sidebar + sticky minimal top header (`Brand / Section Breadcrumb` on left, single primary `New Campaign` action button on right) + `1200px` max-width responsive main canvas. Zero pill-badge clutter (metadata rendered as clean unboxed text with `·` separators), no thick left accent borders, and single-elevation flat hairline cards.

- **Interactive Feedback & Motion**:
  - Instant view switching, optimistic local updates with clear toast confirmations, skeleton loading placeholders during Gemini generation, accessible keyboard focus rings (`focus-visible`), and clean empty/error states with retry actions.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Server-Side SQLite Persistence (`better-sqlite3`)**
  - *Chosen Approach*: Store business profiles, customer groups, saved promos, offers, campaigns, and AI improvement logs in a local SQLite database initialized with schema migrations and realistic Indian SMB seed data on first boot.
  - *Why*: Survives page refreshes and server restarts, enables real SQL aggregations for Chart.js analytics, and keeps queries fast and deterministic.
  - *Alternatives Considered*: Browser `localStorage` (cannot support server-side analytics or persistent multi-entity relational joins) or external cloud DB (unnecessary setup friction for a 2-hour hackathon MVP).

- **Decision 2: Structured JSON Output via Server-Side `@google/genai`**
  - *Chosen Approach*: Route all AI requests through Express `/api/ai/*` endpoints using `gemini-4-hydrogen` with explicit `responseSchema` JSON outputs and `process.env.GEMINI_API_KEY`.
  - *Why*: Guarantees predictable, render-ready structured fields (captions, hashtags, campaign steps, discount math, improvement actions) and keeps credentials strictly on the server.
  - *Alternatives Considered*: Unstructured markdown text generation (harder to copy, save, and link to campaigns cleanly).

- **Decision 3: Direct Chart.js Integration (`chart.js`)**
  - *Chosen Approach*: Wrap Chart.js canvas instances in lightweight React components configured for the dark studio palette and responsive resizing.
  - *Why*: Directly satisfies the requested charting library with zero extra wrapper bloat, full control over tooltips/₹ formatting, and reliable cleanup on unmount.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌────────────────────────────────────────────────────────────────────┐
│                     React Dark Studio Frontend                     │
│  ┌──────────────┐   ┌───────────────────────────────────────────┐  │
│  │ Left Sidebar │   │ Top Breadcrumb Bar + Primary CTA          │  │
│  │  Navigation  │   ├───────────────────────────────────────────┤  │
│  │              │   │ Active Workspace View:                    │  │
│  │ • Overview   │   │  1. Business Profile & Voice Setup        │  │
│  │ • Promo Lab  │   │  2. WhatsApp / IG Promo Generator         │  │
│  │ • Campaigns  │   │  3. Campaign Planner & Offer Lab          │  │
│  │ • Segments   │   │  4. Customer Groups Manager               │  │
│  │ • Offers     │   │  5. Chart.js Analytics & Improvement AI   │  │
│  │ • Analytics  │   └───────────────────────────────────────────┘  │
│  └──────────────┘                        │                         │
└──────────────────────────────────────────┼─────────────────────────┘
                                           │ JSON over /api/*
                                           ▼
┌────────────────────────────────────────────────────────────────────┐
│                    Express Server (server.ts)                      │
│  ┌──────────────────────────┐   ┌───────────────────────────────┐  │
│  │ REST CRUD & Analytics    │   │ Server-Side Gemini Service    │  │
│  │ /api/profile             │   │ /api/ai/captions              │  │
│  │ /api/segments            │   │ /api/ai/campaigns             │  │
│  │ /api/offers              │   │ /api/ai/offers                │  │
│  │ /api/campaigns           │   │ /api/ai/improve-campaign      │  │
│  │ /api/promos              │   └──────────────┬────────────────┘  │
│  │ /api/analytics/summary   │                  │                   │
│  └──────────────┬───────────┘                  │ GEMINI_API_KEY    │
│                 ▼                              ▼                   │
│       ┌───────────────────┐         ┌─────────────────────┐        │
│       │ SQLite Database   │         │ Google Gemini API   │        │
│       │ (better-sqlite3)  │         │ (gemini-4-hydrogen) │        │
│       └───────────────────┘         └─────────────────────┘        │
└────────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**:
  - **Business Profile**: Single active business record (`name`, `category`, `city`, `neighborhood`, `avg_order_value`, `signature_items`, `brand_voice`, `primary_channels`, `goals`).
  - **Customer Groups**: Audience segments (`name`, `description`, `size`, `avg_spend`, `preferred_channel`, `visit_frequency`).
  - **Offers**: Saved discount/combo templates (`title`, `offer_type`, `discount_value`, `promo_code`, `target_segment_id`, `validity_note`, `estimated_margin_impact`).
  - **Promos**: Generated & saved social captions (`channel`, `language`, `tone`, `headline`, `body`, `cta`, `hashtags`, `segment_id`).
  - **Campaigns**: Trackable marketing campaigns (`title`, `channel`, `objective`, `status`, `segment_id`, `offer_id`, `budget_inr`, `reach`, `clicks`, `redemptions`, `revenue_inr`, `start_date`, `end_date`).
  - **Improvement Insights**: Persisted AI retrospectives linked to `campaign_id` (`diagnosis`, `action_items`, `revised_hook`, `next_offer_idea`).

- **Interactive Component & State Mapping**:
  - **Profile Form**: Validates required fields, persists via `PUT /api/profile`, and immediately refreshes context used across all AI generators.
  - **Promo / Campaign / Offer Generators**: Disable buttons with loading state during `/api/ai/*` calls, display clear inline error banners with retry if `GEMINI_API_KEY` is missing or rate-limited, and allow one-click save into SQLite tables.
  - **Campaign Result Logger & Improver**: Inline modal/drawer lets users update `reach`, `clicks`, `redemptions`, `budget_inr`, and `revenue_inr` on any campaign (`PATCH /api/campaigns/:id`), instantly recalculating SQLite analytics aggregates and Chart.js datasets, then triggers `/api/ai/improve-campaign` for tailored post-campaign guidance.

- **Security & Testing Verification**:
  - `GEMINI_API_KEY` stays strictly server-side in `process.env` (never exposed to browser bundles or UI settings forms) with `.env.example` and `.gitignore` configured.
  - All SQLite queries use parameterized prepared statements, and all REST payloads validate types/bounds before persistence.
  - Automated `vitest` suite verifies database schema/CRUD, analytics aggregation math, input validation, and API route contracts.
