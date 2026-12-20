/**
 * Google sign-in for the phone apps.
 *
 * Google sign-in on iOS/Android needs a native library (@react-native-google-signin/google-signin)
 * and a development or store build; Expo Go can't run it. It also needs the hospital's Google
 * OAuth client IDs. Until those exist, the button explains that and the dev sign-in is used for
 * testing. See README.md → "Turning on Google sign-in".
 */
export const googleReady = false;

export async function googleIdToken(): Promise<string> {
  throw new Error("Google sign-in will be switched on once the hospital’s Google account is set up.");
}
