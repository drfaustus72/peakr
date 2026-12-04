import { cfg, makeCookie, nonce } from "../lib/session.mjs";

export default async req => {
  const url = new URL(req.url), state = nonce();
  const auth = new URL("https://www.strava.com/oauth/authorize");
  auth.search = new URLSearchParams({
    client_id: cfg.clientId(), response_type: "code", approval_prompt: "auto",
    scope: "read,activity:read_all", redirect_uri: `${url.origin}/api/strava/callback`, state,
  });
  return new Response(null, { status: 302, headers: { location: auth.toString(), "set-cookie": makeCookie("rp_state", state, 600) } });
};
export const config = { path: "/api/strava/login" };
