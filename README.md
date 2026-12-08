# MarketMate AI

Smart marketing assistant built for Indian small businesses (cafés, neighborhood shops, home kitchens, and boutiques).

**Live URL:** `<https://marketmate-ai.onrender.com>`

---

## 7-Feature Checklist

- [x] **1. Business Profile** — Store business name, type, city, target audience, and product catalog (`/profile`).
- [x] **2. Social Captions & Promo Content** — English & Hindi captions + hashtags per product with tone selector (`/captions`).
- [x] **3. Campaign Suggestions** — 7-day WhatsApp, Instagram, and In-Store campaign planner (`/campaigns`).
- [x] **4. Customer Groups** — AI-generated local customer segments (3–4 actionable groups) (`/segments`).
- [x] **5. Offer & Discount Recommendations** — Margin-safe combo and promo code ideas per segment (`/offers`).
- [x] **6. Basic Analytics** — Chart.js segments & campaign performance dashboard with accessible text summaries (`/dashboard`).
- [x] **7. Result-Based Improvements** — "Improve" action sends reach, clicks, and conversions to Gemini for 3 next-step fixes (`/api/ai/improve`).

---

## Setup & Run Locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Configure `.env` (never commit `.env`):
- `GEMINI_API_KEY`: Your Google Gemini API key (server-side only).
- `FLASK_SECRET_KEY`: Random session signing key.
- `SQLITE_DB_PATH`: `instance/marketmate.db` (auto-created with tables on startup).

Seed sample data and start the app:

```bash
python seed.py          # Optional demo account: demo@marketmate.in / demo12345
flask --app app run     # Opens at http://127.0.0.1:5000
```

## Run Tests

```bash
pytest -v
```

## Deploy on Render

1. Push the `main` branch to GitHub.
2. Create a **New Web Service** on Render (or connect via `render.yaml`).
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2`
3. Add environment variables in Render Dashboard:
   - `GEMINI_API_KEY`
   - `FLASK_SECRET_KEY`
   - `SQLITE_DB_PATH=instance/marketmate.db`

---

## Product & Business Model

- **Target Customers:** Independent cafés, bakeries, kirana/specialty stores, home tiffin kitchens, salons, and local boutiques across Indian cities.
- **Revenue Model (Freemium):**
  - **Free Tier (₹0/mo):** Business profile, 5 products, 10 AI generations/month, basic dashboard.
  - **Growth Plan (₹299–₹499/mo):** Unlimited English/Hindi/regional promo generations, saved campaign history, segment-wise offer tracking, and weekly AI optimization.
- **Benefits:** Replaces generic prompts and costly agencies with localized ₹ pricing, WhatsApp/Instagram-ready copy, and closed-loop tracking from reach to conversion.

### Competitor Comparison

| Capability | MarketMate AI | Generic ChatGPT | Canva | Marketing Agency |
| :--- | :--- | :--- | :--- | :--- |
| Indian SMB & ₹ Context | Built-in | Manual prompting | Templates only | High cost |
| English & Hindi Local Copy | 1-click per product | Manual | Manual | Slow turnaround |
| Segment-Linked Offers | Yes | No | No | Yes |
| Results Loop & AI Improve | Built-in | No | No | Monthly report |
| Monthly Cost | ₹0 / ₹299–499 | ₹1,650+ | ₹500+ | ₹15,000+ |

## Scalability Plan

1. **Database:** Swap SQLite (`services/db.py`) for managed PostgreSQL via connection pooling for multi-worker concurrency.
2. **Caching & Rate Limits:** Move in-memory cache and sliding-window rate limiter (`services/ai.py`) to Redis.
3. **Channel Integrations:** Add official WhatsApp Business Cloud API and Meta Graph API webhooks for automated metric ingestion.

## Security & Accessibility

- **Security:** Server-only `GEMINI_API_KEY`, Werkzeug password hashing, `HttpOnly`/`SameSite=Lax` sessions, per-request CSRF token verification (`hmac.compare_digest`), parameterized SQLite queries, ownership scoping, and per-user AI rate limiting.
- **Accessibility:** Semantic HTML landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), skip-to-content link, explicit `<label>` on every input, high-contrast CSS (`:focus-visible` outlines), `aria-live="polite"` AI output regions, and text summaries paired with every Chart.js canvas.
