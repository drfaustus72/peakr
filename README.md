# Peakr

A road cycling training plan that lays itself out from an event date and a start date, tells you the next ride, and adjusts when life gets in the way. Rides import from Strava.

- `src/peakr.html`: the app (one page, no build tools). `sh build.sh` writes `public/index.html` from it.
- `netlify/functions/`: Strava sign-in, ride import, and saving your plan (Netlify Blobs).

## Go live on Netlify

1. In Netlify: **Add new site → Import an existing project → GitHub**, pick this repo. Leave the build command empty; the publish directory comes from `netlify.toml`.
2. In **Site configuration → Environment variables**, add:
   - `STRAVA_CLIENT_ID`: from strava.com/settings/api
   - `STRAVA_CLIENT_SECRET`: from the same page
   - `SESSION_SECRET`: any long random string (for example from a password manager)
3. Redeploy so the functions pick up the variables.
4. On strava.com/settings/api, set **Authorization Callback Domain** to your site's domain, for example `peakr-thomas.netlify.app` (no https://, no path).
5. Open the site and press **Connect Strava**.

## How rides match the plan

Each Strava ride (Ride, VirtualRide, Gravel, MTB, e-bike) since the plan's start date fills an open planned ride: the one on the same day first, then a long ride that ran a day or two late, then the closest target that week. Trainer and Zwift rides count as stationary (minutes x1.25). Rides you logged by hand are never overwritten.
