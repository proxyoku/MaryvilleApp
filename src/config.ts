/**
 * App configuration, read from environment variables.
 *
 * Copy `.env.example` to `.env.local` and fill in the values Maryville IT
 * gives you. Variables must start with EXPO_PUBLIC_ so Expo includes them in
 * the app. Never put a secret here: anything in the app can be read by anyone
 * who downloads it.
 */
export const config = {
  /** Maryville login provider (OpenID Connect issuer URL), from IT. */
  authIssuer: process.env.EXPO_PUBLIC_AUTH_ISSUER ?? '',
  /** Client ID of this app's registration with the login provider, from IT. */
  authClientId: process.env.EXPO_PUBLIC_AUTH_CLIENT_ID ?? '',
  /** Extra scopes IT asks for, space separated (e.g. an API scope). */
  authExtraScopes: process.env.EXPO_PUBLIC_AUTH_EXTRA_SCOPES ?? '',

  /**
   * Base URL of the Saints API (the small backend that talks to Canvas, the
   * card system, etc. on the app's behalf). Leave empty to use sample data.
   */
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? '',

  /**
   * Walking-route service. GET {routesUrl}?from=lat,lng&to=lat,lng must return
   * { coordinates: [[lat, lng], ...] } following real campus walkways (for example
   * a Saints API endpoint in front of Google Routes, Apple Maps Server API or
   * OpenRouteService). Leave empty to guide in a straight line.
   */
  routesUrl: process.env.EXPO_PUBLIC_ROUTES_URL ?? '',

  /** Links used for services that open an existing Maryville site or app. */
  links: {
    canvas: process.env.EXPO_PUBLIC_CANVAS_URL ?? '',
    workOrder: process.env.EXPO_PUBLIC_WORK_ORDER_URL ?? '',
    events: process.env.EXPO_PUBLIC_EVENTS_URL ?? '',
  },
};

export const loginConfigured = Boolean(config.authIssuer && config.authClientId);
export const apiConfigured = Boolean(config.apiUrl);
