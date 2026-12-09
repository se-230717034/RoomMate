import { Tabs } from 'expo-router';
import { C, F, Icon, type IconName } from '../../../ui';

const icon = (name: IconName, active: IconName) =>
  function TabIcon({ focused, color }: { focused: boolean; color: unknown }) {
    return <Icon name={focused ? active : name} size={23} color={String(color)} />;
  };

/** Dört sekme: özet, harcamalar, faturalar ve ev (görevler, alışveriş, duyurular, kişiler) */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.ink,
        tabBarInactiveTintColor: C.faint,
        tabBarLabelStyle: { fontFamily: F.s, fontSize: 11 },
        tabBarStyle: { borderTopColor: C.line, backgroundColor: C.bg },
        headerTitleStyle: { fontFamily: F.x, fontSize: 22, color: C.ink },
        headerTitleAlign: 'left',
        headerStyle: { backgroundColor: C.bg },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Özet', headerShown: false, tabBarIcon: icon('pie-chart-outline', 'pie-chart') }} />
      <Tabs.Screen name="expenses" options={{ title: 'Harcamalar', tabBarIcon: icon('receipt-outline', 'receipt') }} />
      <Tabs.Screen name="bills" options={{ title: 'Faturalar', headerTitle: 'Kira ve faturalar', tabBarIcon: icon('calendar-outline', 'calendar') }} />
      <Tabs.Screen name="house" options={{ title: 'Ev', headerShown: false, tabBarIcon: icon('people-outline', 'people') }} />
    </Tabs>
  );
}
