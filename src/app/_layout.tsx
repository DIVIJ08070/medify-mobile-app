import { useEffect } from "react";
import { DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Fraunces_500Medium, Fraunces_600SemiBold } from "@expo-google-fonts/fraunces";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { NotoSerifGujarati_700Bold } from "@expo-google-fonts/noto-serif-gujarati";
import { AuthProvider } from "@/lib/auth";
import { colors, fonts } from "@/lib/theme";

void SplashScreen.preventAutoHideAsync();

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.canvas, card: colors.canvas, primary: colors.crimson600, text: colors.ink, border: colors.line },
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    NotoSerifGujarati_700Bold,
  });

  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <ThemeProvider value={theme}>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.canvas },
            headerShadowVisible: false,
            headerTintColor: colors.crimson600,
            headerTitleStyle: { fontFamily: fonts.bodyBold, color: colors.ink, fontSize: 17 },
            headerBackButtonDisplayMode: "minimal",
            contentStyle: { backgroundColor: colors.canvas },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Home" }} />
          <Stack.Screen name="book" options={{ title: "Book a visit" }} />
          <Stack.Screen name="service/[slug]" options={{ title: "" }} />
          <Stack.Screen name="family" options={{ title: "Family members" }} />
          <Stack.Screen name="patient" options={{ presentation: "modal", title: "Family member" }} />
          <Stack.Screen name="login" options={{ presentation: "modal", headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ presentation: "modal", title: "Your details", gestureEnabled: false }} />
          <Stack.Screen name="walk-in" options={{ presentation: "modal", title: "Add walk-in" }} />
        </Stack>
      </AuthProvider>
    </ThemeProvider>
  );
}
