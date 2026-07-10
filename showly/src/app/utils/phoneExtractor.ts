export function extractAndCleanPhone(summary: string, description: string): { name: string; phone: string } | null {
  const combined = [summary || "", description || ""].join(" ");

  const phoneRegex = /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
  const match = phoneRegex.exec(combined);

  if (!match) return null;

  const raw = match[0];
  const digits = raw.replace(/\D/g, "");
  const phone = digits.length === 10 ? `+1${digits}` : digits.length === 11 ? `+${digits}` : null;

  if (!phone) return null;

  let name = (summary || "").replace(raw, "").replace(/[-–—()\[\]{}<>]/g, "").trim();
  name = name.replace(/\s{2,}/g, " ").trim();

  if (!name) {
    const fallbackName = (summary || "").split(/[-–—]/)[0]?.trim();
    if (fallbackName) name = fallbackName;
  }

  if (!name) return null;

  return { name, phone };
}
