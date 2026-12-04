import { cfg, makeCookie, readCookie, store } from "../lib/session.mjs";

export default async req => {
  const url = new URL(req.url);
  const back = msg => new Response(null, { status: 302, headers: { location: `/?strava=${msg}` } });
  if (url.searchParams.get("error")) return back("denied");
  const state = url.searchParams.get("state"), code = url.searchParams.get("code");
  if (!code || !state || readCookie(req, "rp_state") !== state) return back("failed");
  const scope = url.searchParams.get("scope") || "";
  if (!scope.includes("activity:read")) return back("noscope");
  const r = await fetch("https://www.strava.com/oauth/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: cfg.clientId(), client_secret: cfg.clientSecret(), code, grant_type: "authorization_code" }),
  });
  if (!r.ok) return back("failed");
  const t = await r.json();
  const id = String(t.athlete.id);
  const s = store();
  await s.setJSON(`tokens/${id}`, { access_token: t.access_token, refresh_token: t.refresh_token, expires_at: t.expires_at });
  await s.setJSON(`athletes/${id}`, { firstname: t.athlete.firstname || "", connectedAt: new Date().toISOString() });
  const headers = new Headers({ location: "/?strava=connected" });
  headers.append("set-cookie", makeCookie("rp_session", id, 60 * 60 * 24 * 180));
  headers.append("set-cookie", "rp_state=; Path=/; Max-Age=0");
  return new Response(null, { status: 302, headers });
};
export const config = { path: "/api/strava/callback" };
