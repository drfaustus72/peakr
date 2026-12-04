import { athleteId, json, store } from "../lib/session.mjs";

// The training plan and ride log, one JSON document per athlete.
export default async req => {
  const id = athleteId(req);
  if (!id) return json({ error: "signed_out" }, 401);
  const s = store(), key = `state/${id}`;
  if (req.method === "GET") return json({ state: (await s.get(key, { type: "json" })) || null });
  if (req.method === "PUT") {
    const body = await req.text();
    if (body.length > 500_000) return json({ error: "too_large" }, 413);
    let state; try { state = JSON.parse(body); } catch { return json({ error: "bad_json" }, 400); }
    if (!state || typeof state !== "object" || !state.settings) return json({ error: "bad_state" }, 400);
    const cur = await s.get(key, { type: "json" });
    if (cur && (cur.updatedAt || 0) > (state.updatedAt || 0)) return json({ error: "stale", state: cur }, 409);
    await s.setJSON(key, state);
    return json({ ok: true });
  }
  return json({ error: "method" }, 405);
};
export const config = { path: "/api/state" };
