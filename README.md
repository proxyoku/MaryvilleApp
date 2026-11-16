# Maryville Saints app

One app for Maryville University students: Canvas, dining, Saints ID, events, work orders and other campus services in one place.

Built with **Expo (React Native)**, so one codebase runs on iPhone and Android.

## What works today

- **Maryville login** (Sign in with Maryville). It's ready to connect, but needs settings from IT (see [docs/IT-REQUEST.md](docs/IT-REQUEST.md)). Until then, use **demo mode**.
- **Home screen** from the mockup, with Canvas in place of Gym (Gym is under More).
- **On-campus and commuter views.** On-campus shows Dining, Work Order and dining hours. Commuter shows Parking, Library and lot availability. Students pick one in Profile.
- **Customize home.** Students drag (or use the arrows) to reorder their 5 shortcuts, swap services in from More, and save.
- **Campus map built into the app, like Apple Maps:** Apple Maps on iPhone / Google Maps on Android opening in **satellite view so students see the real campus buildings** (on iPhone in 3D, Apple's Flyover photo-3D buildings where Apple has coverage), plus landmarks, a compass and a drawn-map option. Buildings have category pins (Academic, Food, Housing, Athletics, Services) with search and filters. The student's live blue dot shows which way they're facing. **In-app walking navigation** draws the route, tilts the camera to 3D and follows the student as they walk, shows distance left, minutes and arrival time, and announces arrival. **Preview walk** animates the walk for demos or when you're off campus.
- **Screens:** Saints ID, Calendar, Profile, Notifications, More (with search), and service pages for Canvas, Dining, Parking, Events and Work Order. The other services show a "Coming soon" card.

**Real public Maryville data** is already in the app, from Maryville's own websites (`src/data/maryville.ts`, last checked Nov 11, 2026):

- Dining hours for Gander Dining Hall, Louie's and Starbucks. The app shows Open or Closed right now based on these hours.
- All 27 buildings from the official campus map, in the in-app map
- Public Safety and campus office phone numbers, with tap-to-call
- Student Health and Counseling hours, locations, phone numbers and appointment booking
- Library address, phone and Ask a Librarian link
- Recent event news from Maryville News

**Personal data is still sample data**, and the app labels it on screen: Canvas, Dining Dollars, class schedule, parking counts and notifications. These need Maryville login and IT approval. See "Connecting real data" below.

The public info is typed in by hand, so someone should re-check `src/data/maryville.ts` each semester (dining holiday hours change in Dec/Jan).

## Run it on your phone (first time)

You need a computer with [Node.js](https://nodejs.org) (LTS version) and the **Expo Go** app on your phone.

```bash
cd maryville-app
npm install
npx expo start
```

Then scan the QR code with your phone's camera (iPhone) or the Expo Go app (Android). Tap **Explore in demo mode**.

To try it in a web browser instead, press `w` after `npx expo start`.

> If Expo Go says the project needs a newer or older version, install the Expo Go version that matches SDK 58, or make a development build: `npx expo run:ios` / `npx expo run:android` (needs Xcode / Android Studio), or `npx eas-cli@latest build --profile development` (builds in the cloud).

Before you commit, check your changes:

```bash
npm run typecheck
npx expo lint
```

## How the code is organized

```
src/
  app/                 Screens. Each file is a route (Expo Router).
    _layout.tsx        Wraps the app: login check, data, home layout
    sign-in.tsx        Sign in with Maryville / demo mode
    (tabs)/            Bottom tabs: Home, Map, Saints ID, Calendar, Profile
    more.tsx           All services + search
    customize.tsx      Reorder / swap home shortcuts
    service/[id].tsx   One page per service
  auth/AuthContext.tsx Maryville login (OpenID Connect + PKCE), token storage
  data/
    types.ts           Shapes of all data (assignments, balances, …)
    sample.ts          Sample data used in demo mode
    api.ts             Calls the Saints API once it exists
    DataContext.tsx    Chooses sample vs. real data
  home/
    services.ts        The list of services, the commuter / on-campus presets
    HomeLayoutContext  Saves each student's home screen on the device
  ui/                  Colors, shared components, drag-to-reorder list
```

**Common changes:**

- **Add a service:** add it to `SERVICES` in `src/home/services.ts`. Icon names come from [Feather icons](https://feathericons.com). To give it its own page, add a component to `BODIES` in `src/app/service/[id].tsx`.
- **Change the default shortcuts:** edit `PRESETS` in `src/home/services.ts`.
- **Change colors:** `src/ui/theme.ts`. The app follows the phone's light/dark setting.

## Campus map

**Live GPS navigation:** pick a building → **Directions** → **Start**. The app follows the phone's real location from wherever the student is: the blue dot moves as they walk, the route line shrinks behind them, distance / minutes / arrival time count down, and it switches to **Arrived** (with a vibration) within about 20 m of the building. If the student strays more than 35 m from a real walking route, it recalculates from where they are (at most every 15 s). The screen stays awake while navigating, and spoken directions announce the start, each turn and arrival (mute button in the green banner). **Preview walk** is the animated demo for when you're not on campus. Tracking runs while the app is open; it pauses if the phone is locked or the app is in the background.

The Map tab opens on **Maryville's official campus map** (the June 2025 drawing in `assets/campus-map.png`). On phones it's laid over Apple / Google Maps (`assets/campus-map-overlay.png`, turned to true north and matched to GPS), so students can pinch to zoom, see their blue dot, and walk routes on it. Tapping a building number selects it. **Satellite** and **Streets** switch to Apple / Google's own views. When Marketing updates the campus map, replace both images and the building positions in `src/data/campusMap.ts` (`drawn` pixels), then re-run the matching (see the comments in that file).

Map code: `src/app/(tabs)/map.tsx` (screen), `src/ui/CampusMapView.tsx` (phone map), `src/map/` (location, routes, walking math). Building data: `src/data/campusMap.ts`.

- **15 of 28 buildings have pins**, at approximate positions from public map listings. Fix and finish them with the **Place building pins** tool (below). Unpinned buildings still show in the list and search.

### Placing building pins on campus (team tool)

1. Run a development build (the tool shows in Profile → **Place building pins**). For a regular build, set `EXPO_PUBLIC_TEAM_TOOLS=1`.
2. Walk campus. At each building, stand outside the **main entrance** under open sky, pick the building, and tap **Record position here**. Hold still for 8 seconds. The app averages GPS readings and shows the accuracy (aim for green, ±10 m or better).
3. Check the Map tab: the pin is there right away, and Directions work to it. Recordings are saved on the phone, so the walk can span several days.
4. Tap **Share recorded pins**, send the text to yourself, and paste it inside `RECORDED_POSITIONS = { … }` in `src/data/campusMap.ts`. Every student then gets the pins.

Entrances make better pins than building centers, because walking directions end where students actually go in.
- **Walking routes (real sidewalks, turn-by-turn):**
  - **iPhone:** uses Apple Maps walking directions through the small native module in `modules/walking-directions` (Swift, MapKit). Free, no API key, same routes as the iPhone Maps app. Needs a development or store build (not Expo Go). The Swift code hasn't been compiled yet; build once on a Mac or with EAS to confirm.
  - **Android:** deploy `docs/routes-endpoint.js` (calls the Google Routes API with the key kept on the server; Google lists 10,000 free walking routes a month, then $5 per 1,000) and set `EXPO_PUBLIC_ROUTES_URL` to it. iPhone also uses it as a backup.
  - **Neither available** (Expo Go, web, or no service set up): a straight dotted line labeled "Stay on campus paths."
  - With a real route the banner shows the next turn ("460 ft · Turn right onto Maryville University Dr") with a turn arrow.
- **Off campus:** if you're more than about a mile from campus (or location is off), directions start from the Donius University Center and run as a **Preview walk**.
- **Location** is only used while the map is open (foreground only). The permission message is in `app.config.js`.
- **iPhone** uses Apple Maps and needs no setup.
- **Android** uses Google Maps, which needs a free API key from the [Google Cloud console](https://console.cloud.google.com/) ("Maps SDK for Android"). Set it as `GOOGLE_MAPS_ANDROID_API_KEY` when building (for EAS: `npx eas-cli@latest env:create`). Maryville IT may already have a Google Cloud account to use.
- The map needs a development or store build (`npx expo run:ios`, or EAS). In a web browser it shows a simple preview with the same pins, route and walking dot.

## Connecting Maryville login

1. Send IT the request in [docs/IT-REQUEST.md](docs/IT-REQUEST.md).
2. Copy `.env.example` to `.env.local` and fill in `EXPO_PUBLIC_AUTH_ISSUER` and `EXPO_PUBLIC_AUTH_CLIENT_ID`.
3. Restart with `npx expo start --clear`.

The login uses the standard **OpenID Connect authorization code flow with PKCE**. It works with Microsoft Entra ID, Okta and most university login systems, and it needs **no client secret**. Tokens are kept in the phone's secure storage (Keychain / Keystore).

Login redirects back to the app with `maryville://auth`, which needs a development or store build. It won't work inside Expo Go.

## Connecting real data

The phone should **never** hold keys to Canvas, the card system or the student records system. Instead:

```
Phone app  ──(student's login token)──▶  Saints API  ──▶  Canvas, card system, schedule, facilities…
```

The **Saints API** is a small backend that Maryville IT hosts (or approves). It checks the student's login token and returns only that student's data. `src/data/api.ts` lists the endpoints the app expects. When `EXPO_PUBLIC_API_URL` is set and a student signs in with Maryville, the app uses it automatically instead of sample data.

Suggested order:

1. **Public info first** (no special approval): dining hours, events, building list. Put these in the Saints API, or link to existing pages through the `EXPO_PUBLIC_*_URL` settings.
2. **Canvas** due dates and grades, through the Canvas API.
3. **Dining Dollars, meal swipes and print balance** from the campus card system.
4. **Class schedule** from the student records system.
5. **Mobile Saints ID** through the card system vendor (Apple Wallet / Google Wallet). Don't build a homemade barcode ID.

## Before release

- [ ] Replace the placeholder "M" logo (`src/ui/MaryvilleMark.tsx`) and app icons in `assets/` with official files from University Marketing, with their approval.
- [ ] Confirm the bundle ID `edu.maryville.saints` in `app.json`, or pick a new one with IT. Publishing to the stores should use Maryville's Apple and Google developer accounts.
- [ ] Privacy policy and accessibility review. Student records are covered by FERPA.
- [ ] Remove or hide demo mode in production builds (it's already hidden once login is configured, except in development).
