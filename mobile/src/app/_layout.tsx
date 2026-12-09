import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  SchibstedGrotesk_400Regular,
  SchibstedGrotesk_500Medium,
  SchibstedGrotesk_600SemiBold,
  SchibstedGrotesk_700Bold,
  SchibstedGrotesk_800ExtraBold,
} from '@expo-google-fonts/schibsted-grotesk';
import { AuthProvider, useAuth } from '../auth';
import { C } from '../ui';

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
      <ActivityIndicator size="large" color={C.ink} />
    </View>
  );
}

/**
 * Kök yerleşim. Oturum yoksa yalnız giriş ekranı, evi yoksa ev kurma/katılma,
 * ikisi de varsa uygulamanın kendisi erişilebilir (Stack.Protected ile).
 */
function RootStack() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  const hasHouse = !!session?.houses.length;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && !hasHouse}>
        <Stack.Screen name="house-setup" />
      </Stack.Protected>
      <Stack.Protected guard={hasHouse}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    SchibstedGrotesk_400Regular,
    SchibstedGrotesk_500Medium,
    SchibstedGrotesk_600SemiBold,
    SchibstedGrotesk_700Bold,
    SchibstedGrotesk_800ExtraBold,
  });
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        {fontsLoaded ? <RootStack /> : <Loading />}
      </AuthProvider>
    </SafeAreaProvider>
  );
}
