import { accessToken, athleteId, json } from "../lib/session.mjs";

const RIDE_TYPES = new Set(["Ride", "VirtualRide", "GravelRide", "MountainBikeRide", "EBikeRide", "EMountainBikeRide", "Velomobile"]);

// Rides since ?after=YYYY-MM-DD, trimmed to what the plan needs.
export default async req => {
  try { return await handle(req); }
  catch (e) { console.error("activities failed", e); return json({ error: "server_error", detail: String(e && e.message || e).slice(0, 160) }, 500); }
};

async function handle(req) {
  const id = athleteId(req);
  if (!id) return json({ error: "signed_out" }, 401);
  const token = await accessToken(id);
  if (!token) return json({ error: "reconnect" }, 401);
  const after = new URL(req.url).searchParams.get("after");
  // Strava rejects a missing or future "after", so fall back to 60 days ago and never ask past yesterday.
  const now = Math.floor(Date.now() / 1000);
  let afterTs = /^\d{4}-\d{2}-\d{2}$/.test(after || "") ? Math.floor(Date.parse(after + "T00:00:00Z") / 1000) - 86400 : NaN;
  if (!Number.isFinite(afterTs)) afterTs = now - 60 * 86400;
  afterTs = Math.max(0, Math.min(afterTs, now - 86400));
  const out = [];
  for (let page = 1; page <= 5; page++) {
    const r = await fetch(`https://www.strava.com/api/v3/athlete/activities?after=${afterTs}&per_page=100&page=${page}`, { headers: { authorization: `Bearer ${token}` } });
    if (r.status === 429) return json({ error: "rate_limited" }, 429);
    if (!r.ok) { const t = await r.text().catch(() => ""); console.error("strava activities", r.status, afterTs, t); return json({ error: "strava_error", status: r.status, detail: t.slice(0, 200) }, 502); }
    const list = await r.json();
    for (const a of list) {
      const type = a.sport_type || a.type;
      if (!RIDE_TYPES.has(type)) continue;
      out.push({
        id: String(a.id), name: a.name, date: String(a.start_date_local).slice(0, 10),
        miles: Math.round((a.distance || 0) / 1609.344 * 10) / 10,
        minutes: Math.round((a.moving_time || 0) / 60),
        climbFt: Math.round((a.total_elevation_gain || 0) * 3.28084),
        indoor: !!a.trainer || type === "VirtualRide",
      });
    }
    if (list.length < 100) break;
  }
  return json({ rides: out });
}
export const config = { path: "/api/activities" };
