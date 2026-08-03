# LogShield - Automated Sensitive Data Masking Engine

A **zero-cost, production-grade security gateway** that intercepts log files and masks sensitive PII in real-time.

## What It Does (Simple Explanation)

LogShield acts like a **bouncer for your logs**:

1. You have log files with sensitive data (emails, phone numbers, API keys, SSNs)
2. You send them to LogShield (upload or paste)
3. LogShield finds and replaces sensitive data with `[REDACTED_EMAIL]`, etc.
4. You get back clean, safe logs that can be shared without security risk

**Works with files of any size** - even 10GB+ logs stay under 1MB memory usage!

## Quick Demo

```bash
# Start the server
uvicorn main:app --reload

# Open in browser
http://localhost:8000
```

Upload a `.log` or `.txt` file or paste text - watch it get sanitized instantly!

## Technical Highlights

- **Memory Efficient**: 64KB chunks, O(1) memory usage
- **True Streaming**: No file buffering into memory
- **Async Architecture**: FastAPI + SQLAlchemy async
- **Local Database**: SQLite file tracks all masking operations
- **6 PII Types Detected**: Email, Phone, Credit Card, SSN, IP, API Secrets

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Web UI Dashboard |
| `/api/health` | GET | Health check |
| `/api/mask-file` | POST | Upload file for masking |
| `/api/mask-text` | POST | Mask text snippet |
| `/api/audits` | GET | Audit history & stats |

## Files

- `main.py` - FastAPI application (routes, endpoints, UI)
- `database.py` - SQLite async engine setup
- `models.py` - ORM model for audit records
- `schemas.py` - Pydantic validation schemas
- `masking_utils.py` - Regex patterns and masking logic
- `test_logshield.py` - Test suite

## Requirements

```bash
pip install fastapi sqlalchemy aiosqlite pydantic uvicorn
```

## Why This Matters

- **Security First**: Protects PII in logs before sharing
- **Zero Cost**: Local SQLite, no cloud bills
- **Enterprise Ready**: Handles massive files, tracks all operations
- **Developer Friendly**: Clean code, comprehensive tests, modern patterns

---

Built with ❤️ using Python, FastAPI, and SQLite - all free!