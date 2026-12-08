# MarketMate AI

Smart marketing assistant for Indian small businesses (cafés, shops, and home businesses).

## Local Setup

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
flask --app app run --debug
```

## Run Tests

```bash
pytest
```

## Deploy on Render

- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app`
- Environment variables: `FLASK_SECRET_KEY`, `GEMINI_API_KEY`, `SQLITE_DB_PATH=instance/marketmate.db`
