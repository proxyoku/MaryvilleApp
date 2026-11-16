// Adds settings that come from environment variables on top of app.json.
// See README → "Campus map" for the Android Google Maps key.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    [
      'expo-location',
      { locationWhenInUsePermission: 'Show your location on the campus map so you can find buildings.' },
    ],
    [
      'react-native-maps',
      // iPhone uses Apple Maps (no key needed). Android uses Google Maps, which needs a key.
      { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? '' },
    ],
  ],
});
