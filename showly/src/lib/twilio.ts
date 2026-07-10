import twilio from "twilio";

let _client: twilio.Twilio | null = null;

export function getTwilio(): twilio.Twilio {
  if (_client) return _client;
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) throw new Error("Missing Twilio env vars");
  _client = twilio(sid, token);
  return _client;
}
