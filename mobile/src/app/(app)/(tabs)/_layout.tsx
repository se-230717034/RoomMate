import { Text } from 'react-native';
import { Tabs } from 'expo-router';
import { C } from '../../../ui';

const icon = (emoji: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: 21, opacity: focused ? 1 : 0.55 }}>{emoji}</Text>;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        headerTitleStyle: { color: C.text, fontWeight: '800' },
        headerStyle: { backgroundColor: '#fff' },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Panel', headerShown: false, tabBarIcon: icon('🏠') }} />
      <Tabs.Screen name="bills" options={{ title: 'Faturalar', headerTitle: 'Kira, aidat ve faturalar', tabBarIcon: icon('📅') }} />
      <Tabs.Screen name="expenses" options={{ title: 'Harcamalar', tabBarIcon: icon('🧾') }} />
      <Tabs.Screen name="balances" options={{ title: 'Borçlar', headerTitle: 'Borçlar ve ödeşme', tabBarIcon: icon('💸') }} />
      <Tabs.Screen name="more" options={{ title: 'Diğer', tabBarIcon: icon('☰') }} />
    </Tabs>
  );
}
