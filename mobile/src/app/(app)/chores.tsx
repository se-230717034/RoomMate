import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../../store';
import { addDays, daysBetween, formatDate, FREQ_DAYS, FREQ_LABEL, relativeDays, todayISO, uid, type Chore, type ChoreFrequency } from '../../shared';
import { Avatar, Badge, Btn, C, Chips, confirmAsync, Empty, ErrorText, Fab, Field, Icon, Label, Muted, Row, Screen, Sheet, T } from '../../ui';

export default function Chores() {
  const { state, update, me, memberById } = useStore();
  const [editing, setEditing] = useState<Chore | 'new' | null>(null);
  const today = todayISO();

  const markDone = (c: Chore, memberId: string) =>
    update((s) => ({
      ...s,
      chores: s.chores.map((x) =>
        x.id === c.id
          ? {
              ...x,
              lastDone: today,
              currentIndex: (Math.max(0, x.rotation.indexOf(memberId)) + 1) % Math.max(x.rotation.length, 1),
              history: [{ memberId, date: today }, ...x.history].slice(0, 30),
            }
          : x,
      ),
    }));

  const save = (c: Chore) => {
    update((s) => ({ ...s, chores: s.chores.some((x) => x.id === c.id) ? s.chores.map((x) => (x.id === c.id ? c : x)) : [...s.chores, c] }));
    setEditing(null);
  };
  const remove = async (c: Chore) => {
    if (!(await confirmAsync(`"${c.title}" görevi silinsin mi?`, 'Sil', true))) return;
    update((s) => ({ ...s, chores: s.chores.filter((x) => x.id !== c.id) }));
    setEditing(null);
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        {state.chores.length === 0 && (
          <Empty icon="repeat-outline" text="Çöp, bulaşık, banyo gibi işleri ekle; sıra otomatik dönsün.">
            <Btn title="Görev ekle" icon="add" small onPress={() => setEditing('new')} />
          </Empty>
        )}
        {state.chores.map((c) => {
          const assignee = c.rotation[c.currentIndex % Math.max(c.rotation.length, 1)];
          const due = c.lastDone ? addDays(c.lastDone, FREQ_DAYS[c.frequency]) : today;
          const diff = daysBetween(today, due);
          const mine = assignee === me?.id;
          return (
            <View key={c.id} style={{ gap: 12, paddingBottom: 22, borderBottomWidth: 1, borderColor: C.line }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Pressable onPress={() => setEditing(c)} style={{ flex: 1 }}>
                  <T size={18} w="b">
                    {c.title}
                  </T>
                  <Muted small>
                    {FREQ_LABEL[c.frequency]}
                    {c.lastDone ? ` · son ${formatDate(c.lastDone)}` : ''}
                  </Muted>
                </Pressable>
                <Badge text={relativeDays(diff)} tone={diff < 0 ? 'bad' : diff === 0 ? 'warn' : 'default'} />
              </Row>
              {/* Sıra: şu anki kişi dolu, diğerleri soluk */}
              <Row gap={6}>
                {c.rotation.map((id, i) => {
                  const current = i === c.currentIndex % c.rotation.length;
                  return (
                    <Row key={id + i} gap={6} style={{ opacity: current ? 1 : 0.4 }}>
                      <Avatar member={memberById(id)} size={current ? 34 : 26} />
                      {current && (
                        <T w="s">{mine ? 'Sen' : memberById(id)?.name}</T>
                      )}
                      {i < c.rotation.length - 1 && <Icon name="chevron-forward" size={14} color={C.faint} />}
                    </Row>
                  );
                })}
              </Row>
              <Row style={{ flexWrap: 'wrap' }}>
                <Btn title={mine ? 'Yaptım' : `${memberById(assignee)?.name} yaptı`} small icon="checkmark" onPress={() => markDone(c, assignee)} />
                {me && !mine && c.rotation.includes(me.id) && <Btn title="Ben yaptım" small variant="default" onPress={() => markDone(c, me.id)} />}
              </Row>
            </View>
          );
        })}
      </Screen>
      <Fab label="Görev" onPress={() => setEditing('new')} />
      <Sheet visible={!!editing} title={editing === 'new' ? 'Yeni görev' : 'Görevi düzenle'} onClose={() => setEditing(null)}>
        {editing && <ChoreForm initial={editing === 'new' ? undefined : editing} onSubmit={save} onDelete={editing !== 'new' ? () => remove(editing) : undefined} />}
      </Sheet>
    </View>
  );
}

function ChoreForm({ initial, onSubmit, onDelete }: { initial?: Chore; onSubmit: (c: Chore) => void; onDelete?: () => void }) {
  const { state, memberById } = useStore();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [frequency, setFrequency] = useState<ChoreFrequency>(initial?.frequency ?? 'haftalik');
  const [rotation, setRotation] = useState<string[]>(initial?.rotation ?? state.members.map((m) => m.id));
  const [error, setError] = useState('');

  const move = (i: number, d: number) =>
    setRotation((r) => {
      const j = i + d;
      if (j < 0 || j >= r.length) return r;
      const n = [...r];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  const submit = () => {
    if (!title.trim()) return setError('Görev adını yaz.');
    if (!rotation.length) return setError('Sıraya en az bir kişi ekle.');
    onSubmit({
      id: initial?.id ?? uid(),
      title: title.trim(),
      frequency,
      rotation,
      currentIndex: initial ? Math.min(initial.currentIndex, rotation.length - 1) : 0,
      lastDone: initial?.lastDone,
      history: initial?.history ?? [],
    });
  };

  return (
    <>
      <Field label="Görev" value={title} onChangeText={setTitle} placeholder="ör. Banyo temizliği" />
      <View style={{ gap: 8 }}>
        <Label>Ne sıklıkla?</Label>
        <Chips value={frequency} onChange={setFrequency} options={(Object.keys(FREQ_LABEL) as ChoreFrequency[]).map((f) => ({ value: f, label: FREQ_LABEL[f] }))} />
      </View>
      <View style={{ gap: 4 }}>
        <Label>Sıra</Label>
        {rotation.map((id, i) => (
          <Row key={id} style={{ paddingVertical: 6 }}>
            <T color={C.muted} tabular>
              {i + 1}
            </T>
            <Avatar member={memberById(id)} size={28} />
            <T w="m" style={{ flex: 1 }}>
              {memberById(id)?.name}
            </T>
            <Pressable onPress={() => move(i, -1)} hitSlop={6} accessibilityLabel="Yukarı">
              <Icon name="arrow-up" size={18} color={C.muted} />
            </Pressable>
            <Pressable onPress={() => move(i, 1)} hitSlop={6} accessibilityLabel="Aşağı">
              <Icon name="arrow-down" size={18} color={C.muted} />
            </Pressable>
            <Pressable onPress={() => setRotation((r) => r.filter((x) => x !== id))} hitSlop={6} accessibilityLabel="Sıradan çıkar">
              <Icon name="close" size={18} color={C.muted} />
            </Pressable>
          </Row>
        ))}
        <Row style={{ flexWrap: 'wrap' }}>
          {state.members
            .filter((m) => !rotation.includes(m.id))
            .map((m) => (
              <Btn key={m.id} title={m.name} icon="add" variant="default" small onPress={() => setRotation((r) => [...r, m.id])} />
            ))}
        </Row>
      </View>
      <ErrorText>{error}</ErrorText>
      <Btn title="Kaydet" onPress={submit} />
      {onDelete && <Btn title="Görevi sil" variant="danger" icon="trash-outline" onPress={onDelete} />}
    </>
  );
}
