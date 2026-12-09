import { Pressable, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../auth';
import { StoreProvider, useStore } from '../../store';
import { C } from '../../ui';

/** Sunucu bir değişikliği reddederse üstte kısa bir uyarı göster */
function ErrorBanner() {
  const { error, clearError } = useStore();
  const insets = useSafeAreaInsets();
  if (!error) return null;
  return (
    <Pressable
      onPress={clearError}
      style={{ position: 'absolute', top: insets.top + 8, left: 12, right: 12, backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1, borderRadius: 12, padding: 12, zIndex: 100 }}
    >
      <Text style={{ color: C.neg, fontWeight: '600' }}>{error}</Text>
      <Text style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>Kapatmak için dokun</Text>
    </Pressable>
  );
}

export default function AppLayout() {
  const { session } = useAuth();
  const houseId = session!.houses[0].id;
  return (
    <StoreProvider key={houseId} houseId={houseId}>
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerTintColor: C.primary,
            headerTitleStyle: { color: C.text, fontWeight: '800' },
            headerStyle: { backgroundColor: '#fff' },
            headerBackTitle: 'Geri',
            contentStyle: { backgroundColor: C.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="chores" options={{ title: 'Görev sırası' }} />
          <Stack.Screen name="shopping" options={{ title: 'Alışveriş listesi' }} />
          <Stack.Screen name="board" options={{ title: 'Duyuru panosu' }} />
          <Stack.Screen name="settings" options={{ title: 'Ev ayarları' }} />
        </Stack>
        <ErrorBanner />
      </View>
    </StoreProvider>
  );
}
