import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { processCalendars } from "@/lib/engine";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await processCalendars(userId);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Engine error" }, { status: 500 });
  }
}
