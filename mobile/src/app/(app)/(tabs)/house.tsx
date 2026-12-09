import { Pressable, Share, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import { useStore } from '../../../store';
import { useAuth } from '../../../auth';
import { addDays, daysBetween, FREQ_DAYS, relativeDays, todayISO } from '../../../shared';
import { Avatar, Badge, Btn, C, Icon, ListItem, Muted, Row, Screen, Section, T, type IconName } from '../../../ui';

/** Ev sekmesi: para dışındaki ortak işler tek yerde */
export default function House() {
  const { state, me, memberById } = useStore();
  const { logout } = useAuth();
  const today = todayISO();

  const openShopping = state.shopping.filter((x) => !x.done);
  const pinned = state.notes.find((n) => n.pinned) ?? state.notes[0];
  const chores = state.chores.map((c) => {
    const assignee = c.rotation[c.currentIndex % Math.max(c.rotation.length, 1)];
    const due = c.lastDone ? addDays(c.lastDone, FREQ_DAYS[c.frequency]) : today;
    return { chore: c, assignee, diff: daysBetween(today, due) };
  });
  const lateChores = chores.filter((c) => c.diff < 0).length;

  const go = (href: Href) => router.push(href);
  const row = (href: Href, icon: IconName, title: string, subtitle: string, badge?: { text: string; tone: 'default' | 'bad' | 'warn' | 'ok' }, last?: boolean) => (
    <ListItem
      last={last}
      onPress={() => go(href)}
      left={
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} />
        </View>
      }
      title={title}
      subtitle={subtitle}
      right={
        <Row gap={8}>
          {badge && <Badge text={badge.text} tone={badge.tone} />}
          <Icon name="chevron-forward" size={18} color={C.faint} />
        </Row>
      }
    />
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
    <Screen>
      <View style={{ gap: 14, marginTop: 4 }}>
        <View style={{ gap: 2 }}>
          <Muted small>Evin</Muted>
          <T size={26} w="x" style={{ letterSpacing: -0.5, lineHeight: 30 }}>
            {state.houseName}
          </T>
        </View>
        <Row gap={-6}>
          {state.members.map((m) => (
            <View key={m.id} style={{ borderWidth: 2, borderColor: C.bg, borderRadius: 22 }}>
              <Avatar member={m} size={40} />
            </View>
          ))}
          <T size={14} color={C.muted} style={{ marginLeft: 14 }}>
            {state.members.length} kişi
          </T>
        </Row>
        <Pressable
          onPress={() => Share.share({ message: `RoomMate'te "${state.houseName}" evine katıl. Uygulamada "Koda katıl" deyip şu kodu gir: ${state.inviteCode}` })}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <Row style={{ backgroundColor: C.surface, borderRadius: 14, padding: 14, justifyContent: 'space-between' }}>
            <View>
              <Muted small>Davet kodu</Muted>
              <T size={22} w="x" style={{ letterSpacing: 3 }}>
                {state.inviteCode}
              </T>
            </View>
            <Row gap={6}>
              <Icon name="share-outline" size={18} />
              <T w="s">Paylaş</T>
            </Row>
          </Row>
        </Pressable>
      </View>

      <Section title="Ortak işler">
        {row('/chores', 'repeat-outline', 'Görevler', chores.length ? `${chores.length} görev sırayla dönüyor` : 'Henüz görev yok', lateChores ? { text: `${lateChores} gecikti`, tone: 'bad' } : undefined)}
        {row('/shopping', 'cart-outline', 'Alışveriş listesi', openShopping.length ? openShopping.slice(0, 3).map((x) => x.name).join(', ') : 'Liste boş', openShopping.length ? { text: String(openShopping.length), tone: 'default' } : undefined)}
        {row('/board', 'megaphone-outline', 'Duyurular', pinned ? `${memberById(pinned.authorId)?.name}: ${pinned.text}` : 'Henüz duyuru yok')}
        {row('/balances', 'swap-horizontal-outline', 'Borçlar ve ödemeler', 'Kim kime ne kadar, ödeme geçmişi', undefined, true)}
      </Section>

      <Section title="Hesap">
        {row('/settings', 'people-outline', 'Ev ve kişiler', 'Ev adı, ev arkadaşları, evden ayrılma', undefined, true)}
        <Muted small>{me?.name} olarak giriş yaptın.</Muted>
        <Btn title="Çıkış yap" variant="default" icon="log-out-outline" onPress={logout} style={{ marginTop: 8 }} />
      </Section>
    </Screen>
    </SafeAreaView>
  );
}
