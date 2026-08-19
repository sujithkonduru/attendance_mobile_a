import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthStore } from '@/store/authStore';

// Keep the splash screen visible while we sort out the routing
SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const queryClient = new QueryClient();
  
  const { checkAuth, isAppReady, token, user } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();
  
  // CRITICAL FIX: Get the actual state of the Expo Router tree
  const navigationState = useRootNavigationState(); 

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    // Wait until the store is ready AND the Router tree is fully mounted!
    if (!isAppReady || !navigationState?.key) return;

    const inAuthGroup = segments[0] === '(login)';

    // Perform the routing
    if (!token && !inAuthGroup) {
      router.replace('/(login)');
    } else if (token && inAuthGroup) {
      if (user?.Role === 'head') {
        router.replace('/(head)/(tabs)');
      } else {
        router.replace('/(employee)/(tabs)');
      }
    }

    // Safely drop the splash screen after a tiny delay
    // This gives React Navigation time to render the target screen silently
    setTimeout(() => {
      SplashScreen.hideAsync();
    }, 100);

  }, [isAppReady, navigationState?.key, token, segments, user]);

  // Return nothing while checking. The native Splash Screen covers everything.
  if (!isAppReady) return null;

  return (
    <QueryClientProvider client={queryClient}> 
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(login)" options={{ headerShown: false }} />
        <Stack.Screen name="(head)" options={{ headerShown: false }} />
        <Stack.Screen name="(employee)" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
    </QueryClientProvider>
  );
}