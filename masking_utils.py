import re
from typing import AsyncGenerator, Dict, Tuple

# Pre-compiled optimized regex patterns for maximum performance
PATTERNS = {
    "EMAIL": (
        re.compile(
            r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b"
        ),
        "[REDACTED_EMAIL]",
    ),
    "PHONE": (
        re.compile(
            r"\b(?:\+\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b"
        ),
        "[REDACTED_PHONE]",
    ),
    "CREDIT_CARD": (
        re.compile(
            r"\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|6(?:011|5[0-9]{2})[0-9]{12})\b"
        ),
        "[REDACTED_CREDIT_CARD]",
    ),
    "SSN": (
        re.compile(r"\b\d{3}-\d{2}-\d{4}\b"),
        "[REDACTED_SSN]",
    ),
    "IP_ADDRESS": (
        re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b"),
        "[REDACTED_IP]",
    ),
    "API_SECRET": (
        re.compile(
            r"(?i)(api[_-]?key|secret|token|password|bearer)\s*[:=]\s*['\"]?[a-zA-Z0-9_\-\.]{8,}['\"]?"
        ),
        "[REDACTED_SECRET]",
    ),
}


def mask_text_line(line: str) -> Tuple[str, Dict[str, int]]:
  """Masks sensitive PII in a single line of text and tracks counts per category."""
  counts: Dict[str, int] = {}
  masked_line = line

  for key, (pattern, placeholder) in PATTERNS.items():
    matches = pattern.findall(masked_line)
    if matches:
      counts[key] = len(matches)
      masked_line = pattern.sub(placeholder, masked_line)

  return masked_line, counts


class _AsyncFileAdapter:
    def __init__(self, upload_file):
        self.upload_file = upload_file
        self._pos = 0

    async def read(self, size: int = -1) -> bytes:
        chunk = await self.upload_file.read(size)
        self._pos += len(chunk)
        return chunk


async def stream_mask_file(
    file_stream, chunk_size: int = 65536
) -> AsyncGenerator[Tuple[str, Dict[str, int]], None]:
    """Asynchronously processes a file stream chunk-by-chunk and line-by-line.

    Ensures O(1) constant memory usage for multi-gigabyte log files.
    """
    buffer = ""

    while True:
        chunk = await file_stream.read(chunk_size)
        if not chunk:
            break

        if isinstance(chunk, bytes):
            text_chunk = chunk.decode("utf-8", errors="ignore")
        else:
            text_chunk = chunk

        buffer += text_chunk
        lines = buffer.splitlines(keepends=True)

        if buffer.endswith(("\r", "\n")) or not buffer:
            buffer = ""
        else:
            buffer = lines.pop()

        for line in lines:
            masked_line, counts = mask_text_line(line)
            yield masked_line, counts

    if buffer:
        masked_line, counts = mask_text_line(buffer)
        yield masked_line, counts
