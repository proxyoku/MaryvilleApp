import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { DataProvider } from '@/data/DataContext';
import { HomeLayoutProvider } from '@/home/HomeLayoutContext';
import { PinOverridesProvider } from '@/map/PinOverrides';
import { useTheme } from '@/ui/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <DataProvider>
        <HomeLayoutProvider>
          <PinOverridesProvider>
            <RootStack />
          </PinOverridesProvider>
        </HomeLayoutProvider>
      </DataProvider>
    </AuthProvider>
  );
}

function RootStack() {
  const { status } = useAuth();
  const t = useTheme();

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.red }}>
        <ActivityIndicator color="#FFFFFF" />
      </View>
    );
  }

  const signedIn = status === 'signedIn';
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.bg },
          headerTintColor: t.accentText,
          headerStyle: { backgroundColor: t.bg },
          headerTitleStyle: { color: t.text },
          headerTransparent: false,
        }}
      >
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="more" options={{ presentation: 'modal', headerShown: true, title: 'All services' }} />
          <Stack.Screen name="customize" options={{ presentation: 'modal', headerShown: true, title: 'Customize home' }} />
          <Stack.Screen name="notifications" options={{ presentation: 'modal', headerShown: true, title: 'Notifications' }} />
          <Stack.Screen name="service/[id]" options={{ headerShown: true, title: '' }} />
          <Stack.Screen name="pin-tool" options={{ headerShown: true, title: 'Place building pins' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
