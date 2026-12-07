# Maryville Saints App

The Maryville Saints app is designed to give Maryville University students one place to access campus services and information. This includes Canvas, dining, Saints ID, campus events, work orders, and other student resources.

The app is built using **Expo and React Native**, which allows it to run on both iPhone and Android using the same codebase.

<img width="1290" height="2619" alt="IMG_8307" src="https://github.com/user-attachments/assets/d3c18280-2dbe-4d4b-b8d7-a5ee4992e7f7" />

<img width="645" height="1398" alt="IMG_8309" src="https://github.com/user-attachments/assets/d2bdd51e-5233-4d67-b8ab-7aff5f33892e" />

## Features

Here are some of the features currently available in the app:

- **Maryville Login:** Students can sign in using their Maryville account. The login system is ready to connect but still needs information and approval from IT. Until then, students can use demo mode. See [docs/IT-REQUEST.md](docs/IT-REQUEST.md).
- **Home Screen:** The home screen follows the original mockup, with Canvas replacing Gym. Gym can still be found under More.
- **On-Campus and Commuter Views:** Students can choose their student type in their profile. On-campus students can see dining, work orders, and dining hours. Commuter students can see parking, library information, and parking availability.
- **Customize Home Screen:** Students can rearrange their five shortcuts, replace services with other options from the More section, and save their changes.
- **Campus Map:** The app includes a campus map with building locations, search, and filters. Students can view the campus using satellite or street views, see their current location, and get walking directions. The navigation feature shows the route, distance, estimated time, and arrival information. There is also a Preview Walk option for demonstrations or when students are off campus.
- **Additional Screens:** The app includes Saints ID, Calendar, Profile, Notifications, More, and individual service pages for Canvas, Dining, Parking, Events, Work Orders, Health, Library, Gym, Campus Safety, Advising, Bookstore and Tech Help. Shuttle, Printing, Laundry and Mailroom currently display a Coming Soon message.
- **Campus Safety:** One-tap buttons to call 911 or Public Safety (24/7), a list of what Public Safety can help with (walking escorts, jump starts, lost IDs), and a link to the office on the map.
- **Search:** The search on the More screen finds services by everyday words ("food", "wifi", "escort"), campus buildings (opens them on the map) and campus phone numbers (tap to call).
- **Holiday hours notice:** Around Thanksgiving and winter break, the Dining page warns that hours may differ. Edit `HOURS_NOTICES` in `src/data/maryville.ts` to change the dates. Open/closed status is worked out in campus (Central) time.
- **Accessibility:** Rows, buttons and status pills have screen reader labels, and decorative icons are hidden from VoiceOver/TalkBack.
- **Automatic checks (CI):** `.github/workflows/ci.yml` runs the type check and linter on every push and pull request.

## Maryville University Information

The app already includes public information collected from Maryville University's official websites. This information is stored in `src/data/maryville.ts` and was last checked on November 11, 2026.

Some of the information currently included:

- Dining hours for Gander Dining Hall, Louie's, and Starbucks. The app displays whether each location is currently open or closed.
- All 27 buildings listed on the official campus map.
- Public Safety and campus office phone numbers with tap-to-call options.
- Student Health and Counseling hours, locations, phone numbers, and appointment information.
- Library address, phone number, and Ask a Librarian link.
- Recent event news from Maryville News.

**Important:** Some information in the app is still sample data. This includes Canvas, Dining Dollars, class schedules, parking availability, and notifications. These features will need Maryville login access and IT approval before they can use real student information.

The public information is entered manually, so `src/data/maryville.ts` should be checked each semester to make sure everything is up to date. Dining hours may also change during holidays.

## How to Run the App

To run the app, you will need:

- Node.js (LTS version)
- Expo Go installed on your phone
- A computer with the project files

Open the project in your terminal and run:

```bash
cd maryville-app
npm install
npx expo start
```

Once the app starts, scan the QR code using your phone's camera (iPhone) or the Expo Go app (Android).

Select **Explore in demo mode** to access the app.

To open the app in a web browser instead, press `w` in the terminal after running Expo.

If Expo Go says the project requires a different version, install the Expo Go version that matches SDK 58 or create a development build:

```bash
npx expo run:ios
npx expo run:android
```

These commands require Xcode or Android Studio. You can also create a development build using EAS:

```bash
npx eas-cli@latest build --profile development
```

Before committing changes, check your code by running:

```bash
npm run typecheck
npx expo lint
```

## Project Structure

The project is organized into different folders to keep the code easier to manage.

```text
src/
  app/                 App screens and navigation
    _layout.tsx        Main app layout and login checks
    sign-in.tsx        Maryville login and demo mode
    (tabs)/            Home, Map, Saints ID, Calendar, Profile
    more.tsx           Services and search
    customize.tsx      Customize home screen shortcuts
    service/[id].tsx   Individual service pages

  auth/
    AuthContext.tsx    Maryville login and token storage

  data/
    types.ts           Data types
    sample.ts          Sample data for demo mode
    api.ts             Connects to the Saints API
    DataContext.tsx    Handles sample and real data

  home/
    services.ts        Available services and home screen options
    HomeLayoutContext  Saves home screen settings

  ui/                  Colors and shared components
```

### Making Changes to the App

Here are some common places to make changes:

- **Add a service:** Add it to `SERVICES` in `src/home/services.ts`. Icons come from [Feather Icons](https://feathericons.com). To give the service its own page, add a component to `BODIES` in `src/app/service/[id].tsx`.
- **Change default shortcuts:** Update `PRESETS` in `src/home/services.ts`.
- **Change colors:** Edit `src/ui/theme.ts`. The app also follows the phone's light or dark mode settings.

## Campus Map and Walking Directions

The campus map allows students to find buildings and get walking directions around Maryville's campus.

Students can select a building, choose **Directions**, and tap **Start** to begin navigation.

The navigation feature can:

- Show the student's current location using a blue dot.
- Display the walking route.
- Update the remaining distance and estimated arrival time.
- Provide turn-by-turn directions.
- Announce when the student reaches their destination.
- Recalculate the route if the student walks away from the original path.

The app also includes a **Preview Walk** option. This allows students to see how navigation works without actually walking around campus.

Location tracking runs while the app is open. It pauses when the phone is locked or the app is running in the background.

### Campus Map Information

The Map tab uses Maryville's official campus map from June 2025, stored in `assets/campus-map.png`.

On phones, the map can be viewed with Apple Maps or Google Maps. Students can zoom in, see their location, select buildings, and switch between satellite and street views.

When the university updates its campus map, the images and building locations may also need to be updated.

Relevant files:

- `src/app/(tabs)/map.tsx` – Map screen.
- `src/ui/CampusMapView.tsx` – Phone map.
- `src/map/` – Location and walking navigation features.
- `src/data/campusMap.ts` – Building locations and map information.

### Placing Building Locations

Currently, 15 of the 28 buildings have approximate map locations. The remaining locations can be added using the **Place Building Pins** tool.

To use this tool:

1. Run a development build. The tool can be found under Profile → Place Building Pins. For a regular build, set `EXPO_PUBLIC_TEAM_TOOLS=1`.
2. Walk to each building and stand outside its main entrance.
3. Select the building and tap **Record Position Here**.
4. Stay still for eight seconds while the app records your location.
5. Check the Map tab to make sure the location is correct.
6. When finished, tap **Share Recorded Pins** and copy the results into `RECORDED_POSITIONS` in `src/data/campusMap.ts`.

Recording locations near building entrances helps make walking directions more accurate.

### Walking Routes

The app uses different services depending on the device:

- **iPhone:** Uses Apple Maps walking directions through the native module in `modules/walking-directions`. This requires a development or store build, not Expo Go. The Swift code still needs to be compiled and tested.
- **Android:** Uses the Google Routes API through a backend endpoint in `docs/routes-endpoint.js`. The API key stays on the server. Set `EXPO_PUBLIC_ROUTES_URL` to the endpoint URL.
- **Without a walking route service:** The app displays a dotted line labeled "Stay on campus paths."

If a student is more than approximately one mile away from campus, or their location is unavailable, directions start from the Donius University Center using Preview Walk.

For Android, Google Maps requires an API key from the [Google Cloud Console](https://console.cloud.google.com/). The key can be set using `GOOGLE_MAPS_ANDROID_API_KEY` when building the app.

The map requires a development or store build for full functionality. The web version provides a simpler preview with building locations and walking navigation.

## Connecting Maryville Login

Maryville login still needs to be connected through the university's IT department.

To set it up:

1. Send the IT request in [docs/IT-REQUEST.md](docs/IT-REQUEST.md).
2. Copy `.env.example` to `.env.local`.
3. Add the required values for `EXPO_PUBLIC_AUTH_ISSUER` and `EXPO_PUBLIC_AUTH_CLIENT_ID`.
4. Restart the app using:

```bash
npx expo start --clear
```

The login system uses OpenID Connect with PKCE. It supports university login systems such as Microsoft Entra ID and Okta.

The app does not need a client secret. Login tokens are stored securely on the phone using Keychain or Keystore.

The login redirects back to the app using `maryville://auth`. This requires a development or store build and will not work in Expo Go.

## Connecting Real Student Data

Some features currently use sample information because they need access to Maryville's systems.

The app should not store sensitive API keys for Canvas, student accounts, or other university systems directly on a student's phone.

Instead, the app should connect to a backend service called the **Saints API**.

The process would work like this:

```text
Phone App → Student Login → Saints API → Maryville Systems
```

The Saints API would be hosted or approved by Maryville IT. It would verify the student's login and only return information belonging to that student.

The API endpoints are listed in `src/data/api.ts`.

Once `EXPO_PUBLIC_API_URL` is configured and the student signs in, the app can use real information instead of sample data.

### Suggested Order for Connecting Data

1. **Public Information:** Dining hours, campus events, and building information.
2. **Canvas:** Assignment due dates and grades through the Canvas API.
3. **Dining Dollars:** Meal swipes and printing balances through the campus card system.
4. **Class Schedule:** Student schedules through the university's student records system.
5. **Mobile Saints ID:** Connect the campus card system to Apple Wallet or Google Wallet.

## Before Releasing the App

Before the app is ready for an official release, a few things still need to be completed:

- [ ] Replace the placeholder M logo in `src/ui/MaryvilleMark.tsx` with an official Maryville logo approved by University Marketing.
- [ ] Replace the app icons in `assets/` with approved university files.
- [ ] Confirm the bundle ID `edu.maryville.saints` in `app.json` with IT.
- [ ] Use Maryville's Apple and Google developer accounts when publishing the app.
- [ ] Complete a privacy policy and accessibility review.
- [ ] Make sure student information is handled properly under FERPA.
- [ ] Remove or hide demo mode before the official release once Maryville login is fully configured.

---

**Project:** Maryville Saints App  
**Technology:** Expo, React Native, TypeScript  
**Purpose:** Give Maryville University students easier access to campus services and information.
