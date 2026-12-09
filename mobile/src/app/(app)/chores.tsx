import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useStore } from '../../store';
import { addDays, daysBetween, formatDate, FREQ_DAYS, FREQ_LABEL, relativeDays, todayISO, uid, type Chore, type ChoreFrequency } from '../../shared';
import { Fab } from '../../components/common';
import { Avatar, B, Badge, Btn, C, Card, Chips, confirmAsync, Empty, ErrorText, Field, H2, Label, Muted, Row, Screen, Sheet } from '../../ui';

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

  const since = addDays(today, -30);
  const counts = state.members.map((m) => ({ m, n: state.chores.reduce((t, c) => t + c.history.filter((h) => h.memberId === m.id && h.date >= since).length, 0) }));
  const maxN = Math.max(1, ...counts.map((c) => c.n));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        {state.chores.length === 0 && (
          <Card>
            <Empty icon="🧹" text="Çöp, bulaşık, banyo temizliği gibi görevleri ekle.">
              <Btn title="İlk görevi ekle" onPress={() => setEditing('new')} />
            </Empty>
          </Card>
        )}
        {state.chores.map((c) => {
          const assignee = c.rotation[c.currentIndex % Math.max(c.rotation.length, 1)];
          const due = c.lastDone ? addDays(c.lastDone, FREQ_DAYS[c.frequency]) : today;
          const diff = daysBetween(today, due);
          const mine = assignee === me?.id;
          return (
            <Card key={c.id} style={{ gap: 12, ...(mine ? { borderColor: '#a5b4fc', borderWidth: 2 } : {}) }}>
              <Row>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: C.text }}>{c.title}</Text>
                  <Muted small>
                    {FREQ_LABEL[c.frequency]}
                    {c.lastDone ? ` · son: ${formatDate(c.lastDone)}` : ''}
                  </Muted>
                </View>
                <Btn title="Düzenle" variant="ghost" small onPress={() => setEditing(c)} />
              </Row>
              <Row style={{ backgroundColor: '#f8f8fd', padding: 10, borderRadius: 12 }}>
                <Avatar member={memberById(assignee)} size={40} />
                <View style={{ flex: 1 }}>
                  <Muted small>Sırada</Muted>
                  <B>{mine ? 'Sen' : memberById(assignee)?.name}</B>
                </View>
                <Badge text={relativeDays(diff)} tone={diff < 0 ? 'bad' : diff === 0 ? 'warn' : 'default'} />
              </Row>
              <Row gap={4}>
                {c.rotation.map((id, i) => (
                  <View key={id + i} style={{ opacity: i === c.currentIndex % c.rotation.length ? 1 : 0.35 }}>
                    <Avatar member={memberById(id)} size={22} />
                  </View>
                ))}
              </Row>
              <Row style={{ flexWrap: 'wrap' }}>
                <Btn title={mine ? '✓ Yaptım' : `✓ ${memberById(assignee)?.name} yaptı`} small onPress={() => markDone(c, assignee)} />
                {me && !mine && c.rotation.includes(me.id) && <Btn title="Ben yaptım" small variant="default" onPress={() => markDone(c, me.id)} />}
              </Row>
            </Card>
          );
        })}

        {state.chores.length > 0 && (
          <Card style={{ gap: 10 }}>
            <H2>Son 30 günde katkı</H2>
            {counts.map(({ m, n }) => (
              <Row key={m.id}>
                <Avatar member={m} size={22} />
                <Text style={{ width: 70, color: C.text }} numberOfLines={1}>
                  {m.name}
                </Text>
                <View style={{ flex: 1, height: 10, backgroundColor: '#f1f2f8', borderRadius: 99, overflow: 'hidden' }}>
                  <View style={{ width: `${(n / maxN) * 100}%`, height: '100%', backgroundColor: m.color, borderRadius: 99 }} />
                </View>
                <Muted small>{n} görev</Muted>
              </Row>
            ))}
          </Card>
        )}
      </Screen>
      <Fab onPress={() => setEditing('new')} />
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
      <Label>Ne sıklıkla?</Label>
      <Chips value={frequency} onChange={setFrequency} options={(Object.keys(FREQ_LABEL) as ChoreFrequency[]).map((f) => ({ value: f, label: FREQ_LABEL[f] }))} />
      <Label>Sıra</Label>
      {rotation.map((id, i) => (
        <Row key={id} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 8, backgroundColor: '#fff' }}>
          <Muted>{i + 1}.</Muted>
          <Avatar member={memberById(id)} size={24} />
          <Text style={{ flex: 1, fontWeight: '600', color: C.text }}>{memberById(id)?.name}</Text>
          {[
            ['↑', () => move(i, -1)],
            ['↓', () => move(i, 1)],
            ['✕', () => setRotation((r) => r.filter((x) => x !== id))],
          ].map(([t, fn]) => (
            <Pressable key={t as string} onPress={fn as () => void} hitSlop={6} style={{ paddingHorizontal: 8 }}>
              <Text style={{ fontSize: 18, color: C.muted }}>{t as string}</Text>
            </Pressable>
          ))}
        </Row>
      ))}
      {state.members
        .filter((m) => !rotation.includes(m.id))
        .map((m) => (
          <Btn key={m.id} title={`+ ${m.name}`} variant="default" small onPress={() => setRotation((r) => [...r, m.id])} />
        ))}
      <ErrorText>{error}</ErrorText>
      <Btn title="Kaydet" onPress={submit} />
      {onDelete && <Btn title="Görevi sil" variant="danger" onPress={onDelete} />}
    </>
  );
}
