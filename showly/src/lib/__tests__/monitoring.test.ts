import { describe, it, expect, vi, afterEach } from "vitest";
import {
  truncate,
  getEventDataKeys,
  logFailure,
  alertDiscord,
  resetDiscordWarning,
} from "../monitoring";

// ─── truncate ────────────────────────────────────────────

describe("truncate", () => {
  it("returns string unchanged if under max", () => {
    expect(truncate("hello", 10)).toBe("hello");
  });

  it("truncates and adds ... when over max", () => {
    expect(truncate("hello world", 5)).toBe("hello...");
  });

  it("returns exact string at max length", () => {
    expect(truncate("hello", 5)).toBe("hello");
  });

  it("handles empty string", () => {
    expect(truncate("", 10)).toBe("");
  });
});

// ─── getEventDataKeys ────────────────────────────────────

describe("getEventDataKeys", () => {
  it("returns comma-joined keys from event.data", () => {
    const event = { data: { function_id: "test", run_id: "123" } };
    expect(getEventDataKeys(event)).toBe("function_id, run_id");
  });

  it("returns 'none' when event.data is missing", () => {
    expect(getEventDataKeys({})).toBe("none");
  });

  it("returns 'none' when event.data is undefined", () => {
    expect(getEventDataKeys({ data: undefined })).toBe("none");
  });
});

// ─── logFailure ──────────────────────────────────────────

describe("logFailure", () => {
  it("logs a JSON error to console.error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("test failure");
    const event = { data: { function_id: "daily-deal-blast" } };

    logFailure("daily-deal-blast", error, event);

    expect(spy).toHaveBeenCalledOnce();
    const logged = JSON.parse(spy.mock.calls[0][0]);
    expect(logged.level).toBe("ERROR");
    expect(logged.function_id).toBe("daily-deal-blast");
    expect(logged.job_name).toBe("8AM Daily Deal Blast");
    expect(logged.error_message).toBe("test failure");
    expect(logged.event_data_keys).toBe("function_id");

    spy.mockRestore();
  });

  it("maps unknown function IDs to raw ID", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("fail");

    logFailure("unknown-job", error, { data: {} });

    const logged = JSON.parse(spy.mock.calls[0][0]);
    expect(logged.job_name).toBe("unknown-job");

    spy.mockRestore();
  });
});

// ─── alertDiscord ────────────────────────────────────────

describe("alertDiscord", () => {
  const originalEnv = process.env.DISCORD_WEBHOOK_URL;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.DISCORD_WEBHOOK_URL;
    } else {
      process.env.DISCORD_WEBHOOK_URL = originalEnv;
    }
    resetDiscordWarning();
    vi.restoreAllMocks();
  });

  it("skips silently and logs warning when DISCORD_WEBHOOK_URL is not set", async () => {
    delete process.env.DISCORD_WEBHOOK_URL;
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await alertDiscord("daily-deal-blast", new Error("test"), { data: {} });

    expect(warnSpy).toHaveBeenCalledOnce();
    expect(warnSpy.mock.calls[0][0]).toContain("DISCORD_WEBHOOK_URL not set");
    warnSpy.mockRestore();
  });

  it("only logs the missing-env warning once", async () => {
    delete process.env.DISCORD_WEBHOOK_URL;
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await alertDiscord("daily-deal-blast", new Error("test"), { data: {} });
    await alertDiscord("daily-deal-blast", new Error("test"), { data: {} });

    expect(warnSpy).toHaveBeenCalledOnce();
    warnSpy.mockRestore();
  });

  it("posts to Discord with correct embed structure", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });

    await alertDiscord(
      "daily-deal-blast",
      new Error("Google Calendar API error: 401"),
      { data: { function_id: "daily-deal-blast", run_id: "run-abc" } },
      mockFetch,
    );

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe("https://discord.com/api/webhooks/test");

    const body = JSON.parse(options.body);
    expect(body.embeds).toHaveLength(1);

    const embed = body.embeds[0];
    expect(embed.title).toBe("Showly Function Failed");
    expect(embed.color).toBe(0xed4245);

    const fieldNames = embed.fields.map((f: { name: string }) => f.name);
    expect(fieldNames).toContain("Job");
    expect(fieldNames).toContain("Function ID");
    expect(fieldNames).toContain("Time (ET)");
    expect(fieldNames).toContain("Error");
    expect(fieldNames).toContain("Event Data Keys");
    expect(fieldNames).toContain("Stack (truncated)");

    const errorField = embed.fields.find((f: { name: string }) => f.name === "Error");
    expect(errorField.value).toBe("Google Calendar API error: 401");

    const keysField = embed.fields.find((f: { name: string }) => f.name === "Event Data Keys");
    expect(keysField.value).toBe("function_id, run_id");
  });

  it("does not crash when Discord returns 429 rate limit", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";
    const mockFetch = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      alertDiscord("hourly-reminder", new Error("rate limited"), { data: {} }, mockFetch),
    ).resolves.toBeUndefined();

    expect(mockFetch).toHaveBeenCalledOnce();
    errorSpy.mockRestore();
  });

  it("does not crash when Discord fetch throws a network error", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";
    const mockFetch = vi.fn().mockRejectedValue(new Error("fetch failed"));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      alertDiscord("night-before-lockdown", new Error("timeout"), { data: {} }, mockFetch),
    ).resolves.toBeUndefined();

    expect(errorSpy).toHaveBeenCalled();
    expect(errorSpy.mock.calls[0][0]).toContain("Discord webhook failed");
    errorSpy.mockRestore();
  });

  it("truncates long error messages in the embed", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    const longMessage = "x".repeat(2000);

    await alertDiscord("daily-deal-blast", new Error(longMessage), { data: {} }, mockFetch);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    const errorField = body.embeds[0].fields.find((f: { name: string }) => f.name === "Error");
    expect(errorField.value.length).toBeLessThanOrEqual(1027); // 1024 + "..."
    expect(errorField.value).toContain("...");
  });

  it("handles malformed error object with no stack", async () => {
    process.env.DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/test";
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    const error = { name: "Error", message: "something broke" } as Error;

    await alertDiscord("daily-deal-blast", error, { data: {} }, mockFetch);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    const stackField = body.embeds[0].fields.find((f: { name: string }) => f.name === "Stack (truncated)");
    expect(stackField.value).toBe("No stack trace");
  });
});
