import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

const LOG_DIR = join(process.cwd(), ".mock");
const LOG_FILE = join(LOG_DIR, "sms-log.json");

export type MockSmsEntry = {
  id: string;
  to: string;
  from: string;
  body: string;
  timestamp: string;
  clicked: boolean;
  clickedAt: string | null;
  type: "blast" | "reminder" | "lockdown" | "checkin_link";
  businessId: string;
  customerName?: string;
};

function ensureDir() {
  if (!existsSync(LOG_DIR)) mkdirSync(LOG_DIR, { recursive: true });
}

export function getMockSmsLog(): MockSmsEntry[] {
  ensureDir();
  if (!existsSync(LOG_FILE)) return [];
  try {
    return JSON.parse(readFileSync(LOG_FILE, "utf-8"));
  } catch {
    return [];
  }
}

export function appendMockSms(entry: Omit<MockSmsEntry, "id" | "timestamp" | "clicked" | "clickedAt">) {
  const log = getMockSmsLog();
  log.push({
    ...entry,
    id: `mock-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    clicked: false,
    clickedAt: null,
  });
  writeFileSync(LOG_FILE, JSON.stringify(log, null, 2));
}

export function clickMockSms(id: string) {
  const log = getMockSmsLog();
  const entry = log.find((e) => e.id === id);
  if (entry) {
    entry.clicked = true;
    entry.clickedAt = new Date().toISOString();
  }
  writeFileSync(LOG_FILE, JSON.stringify(log, null, 2));
}

export function clearMockSmsLog() {
  ensureDir();
  writeFileSync(LOG_FILE, "[]");
}

export function getMockSmsStats() {
  const log = getMockSmsLog();
  const total = log.length;
  const clicked = log.filter((e) => e.clicked).length;
  const revenue = clicked * 50; // avg $50 per booking
  return { total, clicked, revenue };
}
