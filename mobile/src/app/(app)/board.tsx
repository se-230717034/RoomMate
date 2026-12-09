import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useStore } from '../../store';
import { formatDate, todayISO, uid } from '../../shared';
import { Avatar, Btn, C, Card, confirmAsync, Empty, Muted, Row, s, Screen } from '../../ui';

export default function Board() {
  const { state, update, me, memberById } = useStore();
  const [text, setText] = useState('');
  const notes = [...state.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));

  const add = () => {
    if (!text.trim() || !me) return;
    update((st) => ({ ...st, notes: [{ id: uid(), authorId: me.id, text: text.trim(), createdAt: todayISO(), pinned: false }, ...st.notes] }));
    setText('');
  };
  const togglePin = (id: string) => update((st) => ({ ...st, notes: st.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)) }));
  const remove = async (id: string) => {
    if (!(await confirmAsync('Not silinsin mi?', 'Sil', true))) return;
    update((st) => ({ ...st, notes: st.notes.filter((n) => n.id !== id) }));
  };

  return (
    <Screen>
      <Card style={{ gap: 10 }}>
        <TextInput
          style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]}
          value={text}
          onChangeText={setText}
          multiline
          placeholder="Ev arkadaşlarına bir not yaz..."
          placeholderTextColor="#9aa0b4"
        />
        <Btn title="Paylaş" onPress={add} disabled={!text.trim()} />
      </Card>
      {notes.length === 0 && (
        <Card>
          <Empty icon="📌" text="Henüz duyuru yok." />
        </Card>
      )}
      {notes.map((n) => (
        <View
          key={n.id}
          style={{
            backgroundColor: n.pinned ? C.primarySoft : '#fffbea',
            borderColor: n.pinned ? '#c7d2fe' : '#fde68a',
            borderWidth: 1,
            borderRadius: 16,
            padding: 14,
            gap: 12,
          }}
        >
          <Text style={{ color: C.text, fontSize: 15, lineHeight: 21 }}>{n.text}</Text>
          <Row>
            <Avatar member={memberById(n.authorId)} size={22} />
            <Muted small>
              {memberById(n.authorId)?.name} · {formatDate(n.createdAt)}
            </Muted>
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => togglePin(n.id)} hitSlop={8}>
              <Text style={{ fontSize: 18 }}>{n.pinned ? '📌' : '📍'}</Text>
            </Pressable>
            <Pressable onPress={() => remove(n.id)} hitSlop={8}>
              <Text style={{ fontSize: 18 }}>🗑</Text>
            </Pressable>
          </Row>
        </View>
      ))}
    </Screen>
  );
}
