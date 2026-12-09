import { useEffect, useState } from 'react';
import { Pressable, Share, Text, TextInput } from 'react-native';
import { useStore } from '../../store';
import { useAuth } from '../../auth';
import { api } from '../../api';
import { computeBalances, formatTL, MEMBER_COLORS, uid } from '../../shared';
import { Avatar, Badge, Btn, C, Card, confirmAsync, H2, Muted, notify, Row, s, Screen } from '../../ui';

/** Yazarken değil, klavyeden çıkınca kaydeden metin kutusu: sunucuya her harfte istek gitmesin */
function CommitInput({ value, onCommit, style }: { value: string; onCommit: (v: string) => void; style?: object }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const commit = () => {
    const t = v.trim();
    if (t && t !== value) onCommit(t);
    else setV(value);
  };
  return <TextInput style={[s.input, style]} value={v} onChangeText={setV} onEndEditing={commit} onBlur={commit} maxLength={40} />;
}

export default function Settings() {
  const { state, update, reload, me } = useStore();
  const { refresh, logout } = useAuth();
  const [newName, setNewName] = useState('');
  const balances = computeBalances(state.members, state.expenses, state.payments);

  const shareCode = () =>
    Share.share({ message: `RoomMate'te "${state.houseName}" evine katıl! Uygulamada "Koda katıl" deyip şu kodu gir: ${state.inviteCode}` });

  const newCode = async () => {
    if (!(await confirmAsync('Yeni davet kodu oluşturulsun mu? Eski kod artık çalışmaz.', 'Yenile'))) return;
    await api(`/houses/${state.houseId}/invite-code`, { method: 'POST' });
    await reload();
  };

  const addMember = () => {
    const name = newName.trim();
    if (!name) return;
    update((st) => {
      const id = uid();
      return {
        ...st,
        members: [...st.members, { id, name, color: MEMBER_COLORS[st.members.length % MEMBER_COLORS.length], userId: null }],
        bills: st.bills.map((b) => ({ ...b, weights: { ...b.weights, [id]: 1 } })),
        chores: st.chores.map((c) => ({ ...c, rotation: [...c.rotation, id] })),
      };
    });
    setNewName('');
  };

  const removeMember = async (id: string) => {
    const bal = balances[id] ?? 0;
    if (bal !== 0) return notify(`Bu kişinin ${formatTL(Math.abs(bal))} ${bal > 0 ? 'alacağı' : 'borcu'} var. Önce ödeşmeyi kaydedin.`);
    if (!(await confirmAsync('Bu kişi evden çıkarılsın mı? Geçmiş kayıtlarda adı görünmeye devam eder.', 'Çıkar', true))) return;
    update((st) => {
      const fallback = st.members.find((m) => m.id !== id)!.id;
      return {
        ...st,
        members: st.members.filter((m) => m.id !== id),
        bills: st.bills.map((b) => {
          const { [id]: _, ...rest } = b.weights;
          return { ...b, weights: rest, payerId: b.payerId === id ? fallback : b.payerId };
        }),
        chores: st.chores.map((c) => {
          const rotation = c.rotation.filter((x) => x !== id);
          return { ...c, rotation: rotation.length ? rotation : [fallback], currentIndex: rotation.length ? c.currentIndex % rotation.length : 0 };
        }),
      };
    });
  };

  const leave = async () => {
    if (!(await confirmAsync('Bu evden ayrılmak istiyor musun? Kayıtların evde kalır; davet koduyla tekrar katılabilirsin.', 'Ayrıl', true))) return;
    await api(`/houses/${state.houseId}/leave`, { method: 'POST' });
    await refresh();
  };

  return (
    <Screen>
      <Card style={{ gap: 12, alignItems: 'center' }}>
        <H2>Ev arkadaşlarını davet et</H2>
        <Muted small>Bu kodu paylaş. Uygulamada hesap açıp "Koda katıl" diyerek eve girerler.</Muted>
        <Text selectable style={{ fontSize: 32, fontWeight: '900', letterSpacing: 6, color: C.primary, backgroundColor: C.primarySoft, paddingHorizontal: 18, paddingVertical: 8, borderRadius: 14, overflow: 'hidden' }}>
          {state.inviteCode}
        </Text>
        <Row>
          <Btn title="Kodu paylaş" onPress={shareCode} />
          <Btn title="Yeni kod" variant="default" onPress={newCode} />
        </Row>
      </Card>

      <Card style={{ gap: 8 }}>
        <H2>Evin adı</H2>
        <CommitInput value={state.houseName} onCommit={(name) => update((st) => ({ ...st, houseName: name }))} />
      </Card>

      <Card style={{ gap: 10 }}>
        <H2>Ev arkadaşları</H2>
        {state.members.map((m) => (
          <Row key={m.id}>
            <Pressable onPress={() => update((st) => ({ ...st, members: st.members.map((x) => (x.id === m.id ? { ...x, color: MEMBER_COLORS[(MEMBER_COLORS.indexOf(x.color) + 1) % MEMBER_COLORS.length] } : x)) }))}>
              <Avatar member={m} size={34} />
            </Pressable>
            <CommitInput style={{ flex: 1, minWidth: 0, paddingVertical: 8 }} value={m.name} onCommit={(name) => update((st) => ({ ...st, members: st.members.map((x) => (x.id === m.id ? { ...x, name } : x)) }))} />
            <Badge text={m.id === me?.id ? 'sen' : m.userId ? 'katıldı' : 'bekliyor'} tone={m.userId ? 'ok' : 'default'} />
            {m.id !== me?.id && (
              <Pressable onPress={() => removeMember(m.id)} hitSlop={8}>
                <Text style={{ fontSize: 18 }}>🗑</Text>
              </Pressable>
            )}
          </Row>
        ))}
        <Muted small>Renk değiştirmek için avatara dokun. Borç durumu: {state.members.map((m) => `${m.name} ${formatTL(balances[m.id] ?? 0)}`).join(' · ')}</Muted>
        <Row>
          <TextInput style={[s.input, { flex: 1, minWidth: 0 }]} value={newName} onChangeText={setNewName} placeholder="Yeni ev arkadaşı adı" onSubmitEditing={addMember} placeholderTextColor="#9aa0b4" maxLength={40} />
          <Btn title="Ekle" onPress={addMember} disabled={!newName.trim()} />
        </Row>
      </Card>

      <Btn title="Çıkış yap" variant="default" onPress={logout} />
      <Btn title="Evden ayrıl" variant="danger" onPress={leave} />
    </Screen>
  );
}
