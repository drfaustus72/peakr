import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import { getStore } from "@netlify/blobs";

const env = k => (globalThis.Netlify?.env?.get(k) ?? process.env[k]);
export const cfg = {
  clientId: () => env("STRAVA_CLIENT_ID"),
  clientSecret: () => env("STRAVA_CLIENT_SECRET"),
  secret: () => env("SESSION_SECRET"),
};
export const store = () => getStore({ name: "peakr", consistency: "strong" });

const sign = v => createHmac("sha256", cfg.secret()).update(v).digest("base64url");
export function makeCookie(name, value, maxAge) {
  const v = `${value}.${sign(String(value))}`;
  return `${name}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
export function readCookie(req, name) {
  const raw = (req.headers.get("cookie") || "").split(/;\s*/).find(c => c.startsWith(name + "="));
  if (!raw) return null;
  const val = raw.slice(name.length + 1), i = val.lastIndexOf(".");
  if (i < 1) return null;
  const v = val.slice(0, i), sig = Buffer.from(val.slice(i + 1)), good = Buffer.from(sign(v));
  return sig.length === good.length && timingSafeEqual(sig, good) ? v : null;
}
export const athleteId = req => readCookie(req, "rp_session");
export const nonce = () => randomBytes(16).toString("base64url");
export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

// Returns a valid access token for the athlete, refreshing it when it is close to expiry.
export async function accessToken(id) {
  const s = store();
  const tok = await s.get(`tokens/${id}`, { type: "json" });
  if (!tok) return null;
  if (tok.expires_at - 120 > Date.now() / 1000) return tok.access_token;
  const r = await fetch("https://www.strava.com/oauth/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: cfg.clientId(), client_secret: cfg.clientSecret(), grant_type: "refresh_token", refresh_token: tok.refresh_token }),
  });
  if (!r.ok) return null;
  const n = await r.json();
  await s.setJSON(`tokens/${id}`, { access_token: n.access_token, refresh_token: n.refresh_token, expires_at: n.expires_at });
  return n.access_token;
}
