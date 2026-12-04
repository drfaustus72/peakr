import { athleteId, json, store } from "../lib/session.mjs";

export default async (req) => {
  const id = athleteId(req);
  if (req.method === "DELETE") return json({ ok: true }, 200, { "set-cookie": "rp_session=; Path=/; Max-Age=0" });
  if (!id) return json({ signedIn: false });
  const a = await store().get(`athletes/${id}`, { type: "json" });
  return json({ signedIn: true, id, firstname: a?.firstname || "" });
};
export const config = { path: "/api/me" };
