# MarketMate AI

Smart marketing assistant for Indian small businesses (cafés, shops, and home businesses).

## Run Instructions

### 1. Create Environment & Install Dependencies

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Set `GEMINI_API_KEY` and `FLASK_SECRET_KEY` in `.env`. `SQLITE_DB_PATH` defaults to `instance/marketmate.db` and is created automatically on startup.

### 2. Seed Sample Data (Optional)

```bash
python seed.py
```

Demo login: `demo@marketmate.in` / `demo12345`

### 3. Start the Flask App

```bash
flask --app app run --debug
```

Open `http://127.0.0.1:5000`.

### 4. Run Tests

```bash
pytest -v
```

### 5. Deploy on Render

- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app`
- Environment variables: `FLASK_SECRET_KEY`, `GEMINI_API_KEY`, `SQLITE_DB_PATH=instance/marketmate.db`
