/**
 * Walking-route endpoint for the Maryville app (used on Android, and as a
 * backup on iPhone). Deploy it as part of the Saints API, or on its own as a
 * serverless function (Vercel, Netlify, Google Cloud Functions, etc.).
 *
 *   GET /route?from=38.6444,-90.5049&to=38.6466,-90.5020
 *   → { coordinates: [[lat, lng], ...], steps: [{ instruction, latitude, longitude }], source: "Google Maps" }
 *
 * It calls the Google Routes API with WALK mode. The API key stays on the
 * server, never in the app. Set GOOGLE_ROUTES_API_KEY in the server's
 * environment. Google's pricing page lists 10,000 free route requests a month
 * (Compute Routes Essentials), then $5 per 1,000 — check the current page.
 *
 * Then set EXPO_PUBLIC_ROUTES_URL=https://<your-server>/route in the app.
 */

const ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';

// Only answer for trips on or near campus, so the key can't be used for anything else.
const CAMPUS = { latitude: 38.6449, longitude: -90.5046 };
const MAX_KM_FROM_CAMPUS = 3;

async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const from = parse(url.searchParams.get('from'));
    const to = parse(url.searchParams.get('to'));
    if (!from || !to) return send(res, 400, { error: 'Use ?from=lat,lng&to=lat,lng' });
    if (km(from, CAMPUS) > MAX_KM_FROM_CAMPUS || km(to, CAMPUS) > MAX_KM_FROM_CAMPUS) {
      return send(res, 400, { error: 'Routes are only available on campus.' });
    }

    const r = await fetch(ROUTES_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': process.env.GOOGLE_ROUTES_API_KEY,
        'X-Goog-FieldMask':
          'routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.steps.navigationInstruction,routes.legs.steps.startLocation',
      },
      body: JSON.stringify({
        origin: { location: { latLng: from } },
        destination: { location: { latLng: to } },
        travelMode: 'WALK',
      }),
    });
    if (!r.ok) return send(res, 502, { error: `Google Routes returned ${r.status}` });

    const route = (await r.json()).routes?.[0];
    if (!route) return send(res, 404, { error: 'No walking route found.' });

    const steps = (route.legs ?? []).flatMap((leg) =>
      (leg.steps ?? [])
        .filter((s) => s.navigationInstruction?.instructions)
        .map((s) => ({
          instruction: s.navigationInstruction.instructions,
          latitude: s.startLocation.latLng.latitude,
          longitude: s.startLocation.latLng.longitude,
        })),
    );

    send(res, 200, {
      coordinates: decodePolyline(route.polyline.encodedPolyline),
      distance: route.distanceMeters,
      steps,
      source: 'Google Maps',
    });
  } catch {
    send(res, 500, { error: 'Route lookup failed.' });
  }
}

function parse(s) {
  const [latitude, longitude] = String(s ?? '').split(',').map(Number);
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
}

function km(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Google's encoded polyline format → [[lat, lng], ...] */
function decodePolyline(str) {
  const out = [];
  let i = 0, lat = 0, lng = 0;
  while (i < str.length) {
    for (const which of [0, 1]) {
      let shift = 0, result = 0, b;
      do {
        b = str.charCodeAt(i++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (which === 0) lat += delta; else lng += delta;
    }
    out.push([lat / 1e5, lng / 1e5]);
  }
  return out;
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

module.exports = handler;

// Run locally: GOOGLE_ROUTES_API_KEY=... node docs/routes-endpoint.js  → http://localhost:3000/route?from=...&to=...
if (require.main === module) {
  require('http').createServer(handler).listen(3000, () => console.log('Routes endpoint on http://localhost:3000'));
}
