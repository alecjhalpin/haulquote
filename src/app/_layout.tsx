import { Overpass_400Regular } from '@expo-google-fonts/overpass/400Regular';
import { Overpass_600SemiBold } from '@expo-google-fonts/overpass/600SemiBold';
import { Overpass_700Bold } from '@expo-google-fonts/overpass/700Bold';
import { Overpass_800ExtraBold } from '@expo-google-fonts/overpass/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { store as shop } from '../iap/store';
import { startDemo } from '../lib/demo';
import { useStore } from '../store/store';
import { IconButton } from '../ui/kit';
import { FONT, useTheme } from '../ui/theme';

void SplashScreen.preventAutoHideAsync();
startDemo();

function useEntitlement() {
  const setPro = useStore((s) => s.setPro);
  useEffect(() => {
    const refresh = () =>
      void shop.check().then((pro) => {
        // No answer means no signal. Keep the last thing the App Store told us.
        if (pro !== null) setPro(pro);
      });
    const stop = shop.start(setPro);
    refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [setPro]);
}

export default function RootLayout() {
  const [ready, fontError] = useFonts({
    Overpass_400Regular, Overpass_600SemiBold, Overpass_700Bold, Overpass_800ExtraBold,
  });
  const t = useTheme();
  const onboarded = useStore((s) => s.settings.onboarded);
  useEntitlement();
  useEffect(() => {
    if (ready || fontError) void SplashScreen.hideAsync();
  }, [ready, fontError]);
  if (!ready && !fontError) return null;

  const modal = {
    presentation: 'modal' as const,
    headerRight: () => <IconButton name="close" label="Close" size={34} face="transparent" onPress={() => router.back()} />,
  };
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: t.bg },
          headerStyle: { backgroundColor: t.bg },
          headerShadowVisible: false,
          headerTintColor: t.tint,
          headerTitleStyle: { fontFamily: FONT.bold, fontSize: 18, color: t.ink },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Haulworth' }} />
          <Stack.Screen name="items" options={{ ...modal, title: 'Add items' }} />
          <Stack.Screen name="save" options={{ ...modal, title: 'Customer' }} />
          <Stack.Screen name="paywall" options={{ ...modal, title: '' }} />
          <Stack.Screen name="job/[id]" options={{ title: '' }} />
          {/* Full screen, because a sheet follows a finger that's drawing downward. */}
          <Stack.Screen name="job/sign" options={{ ...modal, presentation: 'fullScreenModal', title: 'Customer signature', gestureEnabled: false }} />
          <Stack.Screen name="job/close" options={{ ...modal, title: 'Finish the job' }} />
          <Stack.Screen name="setup/business" options={{ title: 'Your business' }} />
          <Stack.Screen name="setup/prices" options={{ title: 'What you charge' }} />
          <Stack.Screen name="setup/costs" options={{ title: 'What a job costs you' }} />
          <Stack.Screen name="setup/extras" options={{ title: 'Extra charges' }} />
          <Stack.Screen name="setup/truck" options={{ title: 'Truck' }} />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}
