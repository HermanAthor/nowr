import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';
import '../global.css';
import { ClerkProvider, ClerkLoaded, useAuth, useUser } from '@clerk/clerk-expo';
import * as SecureStore from 'expo-secure-store';

import { useAuthStore } from '@/stores';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(auth)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

// Clerk token cache using SecureStore
const tokenCache = {
  async getToken(key: string) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // Silently fail
    }
  },
};

// Custom dark theme for nightlife app
const NowrDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#8B5CF6',
    background: '#0F0F0F',
    card: '#1A1A1A',
    text: '#FFFFFF',
    border: '#1A1A1A',
    notification: '#F472B6',
  },
};

const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || '';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={tokenCache}>
      <ClerkLoaded>
        <AuthHandler />
      </ClerkLoaded>
    </ClerkProvider>
  );
}

// Separate component to handle auth state after Clerk is loaded
function AuthHandler() {
  const { isSignedIn, isLoaded: clerkLoaded } = useAuth();
  const { user: clerkUser } = useUser();
  const { setClerkUser, clearAuth, isNewUser, isLoading } = useAuthStore();
  const segments = useSegments();

  // Sync Clerk user with our store
  useEffect(() => {
    if (!clerkLoaded) return;
    
    if (isSignedIn && clerkUser) {
      setClerkUser(clerkUser.id, clerkUser.primaryEmailAddress?.emailAddress);
    } else {
      clearAuth();
    }
  }, [isSignedIn, clerkUser, clerkLoaded]);

  // Handle routing based on auth state
  useEffect(() => {
    if (!clerkLoaded || isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isSignedIn && !inAuthGroup) {
      router.replace('/(auth)/' as any);
    } else if (isSignedIn && isNewUser) {
      router.replace('/(auth)/onboarding');
    } else if (isSignedIn && !isNewUser && inAuthGroup) {
      router.replace('/(main)');
    }
  }, [isSignedIn, clerkLoaded, isLoading, isNewUser, segments]);

  if (!clerkLoaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  return (
    <ThemeProvider value={NowrDarkTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(main)" />
        <Stack.Screen name="chat" />
        <Stack.Screen name="user" />
        <Stack.Screen name="meetup" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}
