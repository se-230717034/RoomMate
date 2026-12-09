import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../../store';
import { useAuth } from '../../auth';
import { api } from '../../api';
import { computeBalances, formatTL, MEMBER_COLORS, uid } from '../../shared';
import { Avatar, Badge, Btn, C, confirmAsync, Icon, Muted, notify, Row, s, Screen, Section, T } from '../../ui';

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
  const { refresh } = useAuth();
  const [newName, setNewName] = useState('');
  const balances = computeBalances(state.members, state.expenses, state.payments);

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
      <Section title="Evin adı">
        <CommitInput value={state.houseName} onCommit={(name) => update((st) => ({ ...st, houseName: name }))} />
      </Section>

      <Section title="Ev arkadaşları">
        {state.members.map((m) => (
          <Row key={m.id} style={{ paddingVertical: 6 }}>
            <Avatar member={m} size={34} />
            <CommitInput style={{ flex: 1, minWidth: 0, paddingVertical: 9 }} value={m.name} onCommit={(name) => update((st) => ({ ...st, members: st.members.map((x) => (x.id === m.id ? { ...x, name } : x)) }))} />
            <Badge text={m.id === me?.id ? 'sen' : m.userId ? 'katıldı' : 'bekliyor'} tone={m.userId ? 'ok' : 'default'} />
            {m.id !== me?.id ? (
              <Pressable onPress={() => removeMember(m.id)} hitSlop={10} accessibilityLabel={`${m.name} kişisini çıkar`}>
                <Icon name="trash-outline" size={19} color={C.muted} />
              </Pressable>
            ) : (
              <View style={{ width: 19 }} />
            )}
          </Row>
        ))}
        <Row style={{ marginTop: 8 }}>
          <TextInput
            style={[s.input, { flex: 1, minWidth: 0 }]}
            value={newName}
            onChangeText={setNewName}
            placeholder="Yeni ev arkadaşı"
            onSubmitEditing={addMember}
            placeholderTextColor={C.faint}
            maxLength={40}
          />
          <Btn title="Ekle" onPress={addMember} disabled={!newName.trim()} />
        </Row>
        <Muted small>"Bekliyor" olanlar davet koduyla katılınca kendilerini bu listeden seçer.</Muted>
      </Section>

      <Section title="Davet kodu">
        <Row style={{ justifyContent: 'space-between' }}>
          <T size={24} w="x" style={{ letterSpacing: 3 }}>
            {state.inviteCode}
          </T>
          <Btn title="Yeni kod" small variant="default" icon="refresh" onPress={newCode} />
        </Row>
      </Section>

      <Btn title="Evden ayrıl" variant="danger" icon="exit-outline" onPress={leave} />
    </Screen>
  );
}
