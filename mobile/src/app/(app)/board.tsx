import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../../store';
import { formatDate, todayISO, uid } from '../../shared';
import { Avatar, Btn, C, confirmAsync, Empty, Icon, Muted, Row, s, Screen, T } from '../../ui';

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
    if (!(await confirmAsync('Duyuru silinsin mi?', 'Sil', true))) return;
    update((st) => ({ ...st, notes: st.notes.filter((n) => n.id !== id) }));
  };

  return (
    <Screen>
      <View style={{ gap: 10 }}>
        <TextInput
          style={[s.input, { minHeight: 88, textAlignVertical: 'top' }]}
          value={text}
          onChangeText={setText}
          multiline
          placeholder="Ev arkadaşlarına bir not yaz..."
          placeholderTextColor={C.faint}
        />
        <Btn title="Paylaş" onPress={add} disabled={!text.trim()} />
      </View>

      <View style={{ gap: 12 }}>
        {notes.length === 0 && <Empty icon="megaphone-outline" text="Henüz duyuru yok." />}
        {notes.map((n) => (
          <View key={n.id} style={{ backgroundColor: n.pinned ? C.greenSoft : C.surface, borderRadius: 14, padding: 16, gap: 12 }}>
            <T size={16} style={{ lineHeight: 23 }}>
              {n.text}
            </T>
            <Row>
              <Avatar member={memberById(n.authorId)} size={24} />
              <Muted small>
                {memberById(n.authorId)?.name}, {formatDate(n.createdAt)}
              </Muted>
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => togglePin(n.id)} hitSlop={10} accessibilityLabel={n.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}>
                <Icon name={n.pinned ? 'pin' : 'pin-outline'} size={19} color={n.pinned ? C.greenDeep : C.muted} />
              </Pressable>
              <Pressable onPress={() => remove(n.id)} hitSlop={10} accessibilityLabel="Sil">
                <Icon name="trash-outline" size={19} color={C.muted} />
              </Pressable>
            </Row>
          </View>
        ))}
      </View>
    </Screen>
  );
}
