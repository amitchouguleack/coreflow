import { NextRequest, NextResponse } from "next/server";
import { getMockSmsLog, clickMockSms, clearMockSmsLog, getMockSmsStats } from "@/lib/mock-sms";

export const dynamic = "force-dynamic";

export async function GET() {
  const log = getMockSmsLog();
  const stats = getMockSmsStats();
  return NextResponse.json({ log: log.reverse(), stats });
}

export async function POST(req: NextRequest) {
  const { action, id } = await req.json().catch(() => ({}));

  if (action === "click" && id) {
    clickMockSms(id);
    const stats = getMockSmsStats();
    return NextResponse.json({ ok: true, stats });
  }

  if (action === "clear") {
    clearMockSmsLog();
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
