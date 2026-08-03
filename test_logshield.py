import pytest
from fastapi.testclient import TestClient
from masking_utils import mask_text_line, PATTERNS
from main import app
from database import engine, Base

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_database():
    import asyncio
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    
    async def create_tables():
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    
    loop.run_until_complete(create_tables())
    loop.close()
    yield
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    
    async def drop_tables():
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
    
    loop.run_until_complete(drop_tables())
    loop.close()


def test_mask_text_line_email_phone():
  sample = (
      "User test.user@example.com logged in with phone +1-555-123-4567 and IP"
      " 192.168.1.100."
  )
  masked, counts = mask_text_line(sample)
  assert "[REDACTED_EMAIL]" in masked
  assert "[REDACTED_PHONE]" in masked
  assert "[REDACTED_IP]" in masked
  assert counts.get("EMAIL", 0) == 1
  assert counts.get("PHONE", 0) == 1
  assert counts.get("IP_ADDRESS", 0) == 1


def test_health_check():
  response = client.get("/api/health")
  assert response.status_code == 200
  data = response.json()
  assert data["status"] == "healthy"


def test_mask_text_endpoint():
  payload = {
      "text": (
          "Secret api_key = sk_live_1234567890abcdef and email"
          " admin@security.io"
      )
  }
  response = client.post("/api/mask-text", json=payload)
  assert response.status_code == 200
  data = response.json()
  assert "[REDACTED_SECRET]" in data["masked_text"]
  assert "[REDACTED_EMAIL]" in data["masked_text"]
  assert data["total_redactions"] == 2
  assert "audit_id" in data


def test_get_audits_endpoint():
  response = client.get("/api/audits")
  assert response.status_code == 200
  data = response.json()
  assert "total_files" in data
  assert "total_redactions" in data
  assert "category_breakdown" in data
  assert "recent_audits" in data
