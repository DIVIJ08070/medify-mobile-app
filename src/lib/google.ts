import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";

/**
 * Google sign-in for the phone apps, through the native Google library.
 *
 * - The backend checks the ID token against the hospital's *Web* client ID, so that is the one used here.
 *   It is public (the website sends it to every visitor).
 * - Android also needs an *Android* client in the same Google Cloud project, with the package name and the
 *   signing key's SHA-1. iPhone needs an iOS client. See README.md → "Google sign-in".
 * - Expo Go and the web preview don't contain the native library, so the button is off there.
 */
const WEB_CLIENT_ID = "420693328195-f62q3m0bphd4buqiskblonut6jtisbqu.apps.googleusercontent.com";

export const googleReady = Platform.OS === "android" && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

/** Opens Google's account picker. Returns the ID token, or null if the person closed the picker. */
export async function googleIdToken(): Promise<string | null> {
  // Loaded on use: importing it where the native library is missing (Expo Go) would crash the app.
  const { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } = await import("@react-native-google-signin/google-signin");
  GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Forget the last choice, so people sharing a phone can pick their own account.
    await GoogleSignin.signOut().catch(() => null);
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) return null;
    if (!res.data.idToken) throw new Error("Google did not confirm your account. Please try again.");
    return res.data.idToken;
  } catch (e) {
    if (!isErrorWithCode(e)) throw e;
    if (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS) return null;
    if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error("Please update Google Play services on this phone, then try again.");
    console.warn("Google sign-in failed", e.code, e.message);
    throw new Error(`Google sign-in didn’t work (code ${e.code}). Please check your internet and try again.`);
  }
}
