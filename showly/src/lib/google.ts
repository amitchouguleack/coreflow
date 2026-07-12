export async function refreshGoogleToken(refreshToken: string): Promise<string> {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    throw new Error("Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET env vars");
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      grant_type: "refresh_token",
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    const detail = data.error_description || data.error || JSON.stringify(data);
    throw new Error(`Google token refresh failed (${res.status}): ${detail}`);
  }

  if (!data.access_token) {
    throw new Error("Google token refresh returned no access_token");
  }

  return data.access_token;
}

export async function getCalendarEvents(
  accessToken: string,
  timeMin: string,
  timeMax: string
) {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`Google Calendar API error: ${res.status}`);
  const data = await res.json();
  return (data.items || []) as Array<{
    id: string;
    summary?: string;
    description?: string;
    start?: { dateTime?: string; date?: string };
    end?: { dateTime?: string; date?: string };
  }>;
}

export async function patchEventSummary(
  accessToken: string,
  eventId: string,
  newSummary: string
) {
  await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ summary: newSummary }),
    }
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function getTodayRange(_tz: string) {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function getTomorrowRange(_tz: string) {
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() + 1);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setDate(end.getDate() + 1);
  end.setHours(23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function calculateEmptySlots(
  events: Array<{ start?: { dateTime?: string }; end?: { dateTime?: string } }>,
  dayStart: Date,
  dayEnd: Date
): Array<{ start: string; end: string; minutes: number }> {
  const BUSINESS_START = 9;
  const BUSINESS_END = 18;

  const occupied: Array<{ start: Date; end: Date }> = [];
  for (const event of events) {
    const s = event.start?.dateTime ? new Date(event.start.dateTime) : null;
    const e = event.end?.dateTime ? new Date(event.end.dateTime) : null;
    if (s && e) {
      const clippedStart = new Date(Math.max(s.getTime(), dayStart.getTime()));
      clippedStart.setHours(Math.max(clippedStart.getHours(), BUSINESS_START), 0, 0, 0);
      const clippedEnd = new Date(Math.min(e.getTime(), dayEnd.getTime()));
      clippedEnd.setHours(Math.min(clippedEnd.getHours(), BUSINESS_END), 0, 0, 0);
      if (clippedStart < clippedEnd) occupied.push({ start: clippedStart, end: clippedEnd });
    }
  }

  occupied.sort((a, b) => a.start.getTime() - b.start.getTime());

  const empty: Array<{ start: string; end: string; minutes: number }> = [];
  let cursor = new Date(dayStart);
  cursor.setHours(BUSINESS_START, 0, 0, 0);
  const boundary = new Date(dayEnd);
  boundary.setHours(BUSINESS_END, 0, 0, 0);

  for (const block of occupied) {
    if (cursor < block.start) {
      const gapMs = block.start.getTime() - cursor.getTime();
      const gapMin = gapMs / (1000 * 60);
      if (gapMin >= 60) {
        empty.push({ start: fmtHour(cursor), end: fmtHour(block.start), minutes: gapMin });
      }
    }
    if (block.end > cursor) cursor = block.end;
  }

  if (cursor < boundary) {
    const gapMs = boundary.getTime() - cursor.getTime();
    const gapMin = gapMs / (1000 * 60);
    if (gapMin >= 60) {
      empty.push({ start: fmtHour(cursor), end: fmtHour(boundary), minutes: gapMin });
    }
  }

  return empty;
}

function fmtHour(d: Date): string {
  const h = d.getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12} ${ampm}`;
}

export function formatTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
  } catch {
    return dateStr;
  }
}
