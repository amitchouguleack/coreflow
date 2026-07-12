const JOB_NAMES: Record<string, string> = {
  "daily-deal-blast": "8AM Daily Deal Blast",
  "night-before-lockdown": "6PM Night Before Lockdown",
  "hourly-reminder": "1-Hour Before Reminder",
};

let discordWarningLogged = false;

export function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + "..." : str;
}

export function getEventDataKeys(event: Record<string, unknown>): string {
  const data = event.data as Record<string, unknown> | undefined;
  if (!data) return "none";
  return Object.keys(data).join(", ");
}

export function logFailure(functionId: string, error: Error, event: Record<string, unknown>) {
  const jobName = JOB_NAMES[functionId] || functionId;
  const timestamp = new Date().toISOString();
  const dataKeys = getEventDataKeys(event);

  console.error(JSON.stringify({
    level: "ERROR",
    timestamp,
    function_id: functionId,
    job_name: jobName,
    error_name: error.name,
    error_message: error.message,
    event_data_keys: dataKeys,
  }));
}

export async function alertDiscord(
  functionId: string,
  error: Error,
  event: Record<string, unknown>,
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const url = process.env.DISCORD_WEBHOOK_URL;

  if (!url) {
    if (!discordWarningLogged) {
      console.warn("[monitoring] DISCORD_WEBHOOK_URL not set — Discord alerts disabled");
      discordWarningLogged = true;
    }
    return;
  }

  const jobName = JOB_NAMES[functionId] || functionId;
  const timestamp = new Date().toLocaleString("en-US", { timeZone: "America/New_York" });
  const dataKeys = getEventDataKeys(event);
  const stack = error.stack ? truncate(error.stack, 1500) : "No stack trace";

  try {
    await fetchFn(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title: "Showly Function Failed",
            color: 0xed4245,
            fields: [
              { name: "Job", value: jobName, inline: true },
              { name: "Function ID", value: functionId, inline: true },
              { name: "Time (ET)", value: timestamp, inline: true },
              { name: "Error", value: truncate(error.message, 1024) },
              { name: "Event Data Keys", value: dataKeys, inline: true },
              { name: "Stack (truncated)", value: truncate(stack, 1024) },
            ],
          },
        ],
      }),
    });
  } catch (err) {
    console.error("[monitoring] Discord webhook failed:", err instanceof Error ? err.message : err);
  }
}

export function resetDiscordWarning(): void {
  discordWarningLogged = false;
}
