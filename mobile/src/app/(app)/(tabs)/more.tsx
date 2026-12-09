import { router, type Href } from 'expo-router';
import { Text } from 'react-native';
import { useStore } from '../../../store';
import { useAuth } from '../../../auth';
import { Avatar, Badge, Btn, C, Card, ListItem, Muted, Row, Screen } from '../../../ui';

export default function More() {
  const { state, me } = useStore();
  const { session, logout } = useAuth();
  const openShopping = state.shopping.filter((s) => !s.done).length;
  const items: { href: Href; icon: string; title: string; subtitle: string; badge?: string }[] = [
    { href: '/chores', icon: '🧹', title: 'Görev sırası', subtitle: 'Çöp, bulaşık, banyo… sırayla' },
    { href: '/shopping', icon: '🛒', title: 'Alışveriş listesi', subtitle: 'Ortak liste', badge: openShopping ? String(openShopping) : undefined },
    { href: '/board', icon: '📌', title: 'Duyuru panosu', subtitle: 'Ev kuralları ve notlar' },
    { href: '/settings', icon: '⚙️', title: 'Ev ayarları', subtitle: 'Davet kodu, ev arkadaşları' },
  ];

  return (
    <Screen>
      <Card>
        <Row>
          <Avatar member={me} size={44} />
          <Text style={{ flex: 1 }}>
            <Text style={{ fontWeight: '800', fontSize: 17, color: C.text }}>{session?.user.name}</Text>
            {'\n'}
            <Text style={{ color: C.muted }}>{state.houseName}</Text>
          </Text>
        </Row>
      </Card>
      <Card>
        {items.map((it, i) => (
          <ListItem
            key={it.title}
            last={i === items.length - 1}
            onPress={() => router.push(it.href)}
            left={<Text style={{ fontSize: 24 }}>{it.icon}</Text>}
            title={it.title}
            subtitle={it.subtitle}
            right={
              <Row gap={8}>
                {it.badge && <Badge text={it.badge} tone="warn" />}
                <Text style={{ color: C.muted, fontSize: 20 }}>›</Text>
              </Row>
            }
          />
        ))}
      </Card>
      <Btn title="Çıkış yap" variant="default" onPress={logout} />
      <Muted small>{session?.user.email}</Muted>
    </Screen>
  );
}
