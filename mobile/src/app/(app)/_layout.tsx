import { Pressable, View } from 'react-native';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../auth';
import { StoreProvider, useStore } from '../../store';
import { C, F, Icon, Row, T } from '../../ui';

/** Sunucu bir değişikliği reddederse üstte kısa bir uyarı göster */
function ErrorBanner() {
  const { error, clearError } = useStore();
  const insets = useSafeAreaInsets();
  if (!error) return null;
  return (
    <Pressable
      onPress={clearError}
      style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, backgroundColor: C.pink, borderRadius: 12, padding: 14, zIndex: 100 }}
    >
      <Row style={{ alignItems: 'flex-start' }}>
        <Icon name="alert-circle-outline" color={C.pinkInk} />
        <View style={{ flex: 1 }}>
          <T w="s" color={C.pinkInk}>
            {error}
          </T>
          <T size={13} color={C.pinkInk}>
            Kapatmak için dokun
          </T>
        </View>
      </Row>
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
            headerTintColor: C.ink,
            headerTitleStyle: { fontFamily: F.b, fontSize: 17, color: C.ink },
            headerStyle: { backgroundColor: C.bg },
            headerShadowVisible: false,
            headerBackTitle: 'Geri',
            contentStyle: { backgroundColor: C.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="balances" options={{ title: 'Borçlar ve ödemeler' }} />
          <Stack.Screen name="chores" options={{ title: 'Görevler' }} />
          <Stack.Screen name="shopping" options={{ title: 'Alışveriş listesi' }} />
          <Stack.Screen name="board" options={{ title: 'Duyurular' }} />
          <Stack.Screen name="settings" options={{ title: 'Ev ve kişiler' }} />
        </Stack>
        <ErrorBanner />
      </View>
    </StoreProvider>
  );
}
