import "server-only";
import { Apple, Google } from "arctic";
import { appUrl } from "./auth";

export function google() {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  if (!id || !secret) return null;
  return new Google(id, secret, `${appUrl()}/api/auth/google/callback`);
}

export function apple() {
  const { APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY } = process.env;
  if (!APPLE_CLIENT_ID || !APPLE_TEAM_ID || !APPLE_KEY_ID || !APPLE_PRIVATE_KEY) return null;
  const pem = APPLE_PRIVATE_KEY.replace(/\\n/g, "\n")
    .replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const key = Uint8Array.from(Buffer.from(pem, "base64"));
  return new Apple(APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, key, `${appUrl()}/api/auth/apple/callback`);
}

export const oauthEnabled = () => ({ google: Boolean(google()), apple: Boolean(apple()) });
