from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeout
import json
import os
import re
import time
from typing import Any
from google import genai
from google.genai import types

GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-4-hydrogen")
CACHE_TTL_SECONDS = 600
MAX_CACHE_ENTRIES = 200

_CACHE: dict[str, tuple[float, Any]] = {}
_RATE_LIMITS: dict[int, list[float]] = {}
_EXECUTOR = ThreadPoolExecutor(max_workers=4)


class AIServiceError(Exception):
    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.status_code = status_code


def clear_ai_state() -> None:
    _CACHE.clear()
    _RATE_LIMITS.clear()


def check_rate_limit(user_id: int, limit: int = 12, window_seconds: int = 60) -> bool:
    now = time.monotonic()
    recent = [ts for ts in _RATE_LIMITS.get(user_id, []) if now - ts < window_seconds]
    if len(recent) >= limit:
        _RATE_LIMITS[user_id] = recent
        return False
    recent.append(now)
    _RATE_LIMITS[user_id] = recent
    return True


def strip_code_fences(raw_text: str) -> str:
    cleaned = raw_text.strip()
    fence_match = re.match(r"^```(?:json)?\s*\n?(.*?)\n?```$", cleaned, flags=re.DOTALL | re.IGNORECASE)
    if fence_match:
        return fence_match.group(1).strip()
    return cleaned


def _call_model(prompt: str, api_key: str) -> str:
    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(response_mime_type="application/json"),
    )
    return response.text or ""


def generate_json(prompt: str, cache_key: str | None = None, timeout_sec: float = 20.0) -> Any:
    now = time.monotonic()
    if cache_key and cache_key in _CACHE:
        cached_at, cached_value = _CACHE[cache_key]
        if now - cached_at < CACHE_TTL_SECONDS:
            return cached_value

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise AIServiceError("GEMINI_API_KEY is not configured on the server.", 503)

    future = _EXECUTOR.submit(_call_model, prompt, api_key)
    try:
        raw_output = future.result(timeout=timeout_sec)
    except FuturesTimeout as exc:
        future.cancel()
        raise AIServiceError("Gemini request timed out. Please try again.", 504) from exc
    except AIServiceError:
        raise
    except Exception as exc:
        raise AIServiceError(f"AI service error: {exc}", 502) from exc

    stripped = strip_code_fences(raw_output)
    try:
        parsed = json.loads(stripped)
    except json.JSONDecodeError as exc:
        raise AIServiceError("AI returned invalid JSON. Please try again.", 502) from exc

    if cache_key:
        if len(_CACHE) >= MAX_CACHE_ENTRIES:
            oldest_key = next(iter(_CACHE))
            _CACHE.pop(oldest_key, None)
        _CACHE[cache_key] = (now, parsed)

    return parsed
