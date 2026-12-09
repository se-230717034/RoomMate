import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useStore } from '../../store';
import { todayISO, uid } from '../../shared';
import { ExpenseForm, type ExpenseDraft } from '../../components/ExpenseForm';
import { Avatar, Btn, C, Card, Empty, H2, ListItem, Muted, Row, s, Screen, Sheet } from '../../ui';

export default function Shopping() {
  const { state, update, me, memberById } = useStore();
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [toExpense, setToExpense] = useState(false);
  const open = state.shopping.filter((x) => !x.done);
  const bought = state.shopping.filter((x) => x.done);

  const add = () => {
    if (!name.trim() || !me) return;
    update((st) => ({
      ...st,
      shopping: [{ id: uid(), name: name.trim(), qty: qty.trim() || undefined, addedBy: me.id, done: false, createdAt: todayISO() }, ...st.shopping],
    }));
    setName('');
    setQty('');
  };
  const toggle = (id: string) =>
    update((st) => ({ ...st, shopping: st.shopping.map((x) => (x.id === id ? { ...x, done: !x.done, doneBy: !x.done ? me?.id : undefined } : x)) }));
  const remove = (id: string) => update((st) => ({ ...st, shopping: st.shopping.filter((x) => x.id !== id) }));
  const clearBought = () => update((st) => ({ ...st, shopping: st.shopping.filter((x) => !x.done) }));
  const saveExpense = (draft: ExpenseDraft) => {
    update((st) => ({ ...st, expenses: [...st.expenses, { ...draft, id: uid() }], shopping: st.shopping.filter((x) => !x.done) }));
    setToExpense(false);
  };

  const check = (done: boolean, onPress: () => void) => (
    <Pressable onPress={onPress} hitSlop={8} style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: done ? C.pos : '#c7cad8', backgroundColor: done ? C.pos : '#fff', alignItems: 'center', justifyContent: 'center' }}>
      {done && <Text style={{ color: '#fff', fontWeight: '900' }}>✓</Text>}
    </Pressable>
  );

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Card style={{ gap: 10 }}>
          <Row>
            <TextInput style={[s.input, { flex: 1 }]} value={name} onChangeText={setName} placeholder="Ne lazım? ör. Süt" onSubmitEditing={add} returnKeyType="done" placeholderTextColor="#9aa0b4" />
            <TextInput style={[s.input, { width: 90 }]} value={qty} onChangeText={setQty} placeholder="Miktar" placeholderTextColor="#9aa0b4" />
          </Row>
          <Btn title="Listeye ekle" onPress={add} disabled={!name.trim()} />
        </Card>

        <Card>
          {open.length === 0 ? (
            <Empty icon="🛒" text="Alınacak bir şey yok." />
          ) : (
            open.map((x, i) => (
              <ListItem
                key={x.id}
                last={i === open.length - 1}
                left={check(false, () => toggle(x.id))}
                title={x.qty ? `${x.name} · ${x.qty}` : x.name}
                subtitle={`${memberById(x.addedBy)?.name ?? ''} ekledi`}
                right={
                  <Pressable onPress={() => remove(x.id)} hitSlop={8}>
                    <Text style={{ color: C.muted, fontSize: 18 }}>✕</Text>
                  </Pressable>
                }
              />
            ))
          )}
        </Card>

        {bought.length > 0 && (
          <Card style={{ gap: 8 }}>
            <H2>Alındı ({bought.length})</H2>
            {bought.map((x, i) => (
              <ListItem
                key={x.id}
                last={i === bought.length - 1}
                left={check(true, () => toggle(x.id))}
                title={<Text style={{ textDecorationLine: 'line-through', color: C.muted }}>{x.name}</Text>}
                right={x.doneBy ? <Avatar member={memberById(x.doneBy)} size={22} /> : undefined}
              />
            ))}
            <Btn title="Harcama olarak ekle" onPress={() => setToExpense(true)} />
            <Btn title="Listeden temizle" variant="default" onPress={clearBought} />
            <Muted small>Harcama olarak eklersen tutar herkese bölünür ve alınanlar listeden kalkar.</Muted>
          </Card>
        )}
      </Screen>

      <Sheet visible={toExpense} title="Alışverişi harcamaya dönüştür" onClose={() => setToExpense(false)}>
        {toExpense && (
          <ExpenseForm
            initial={{ title: `Market: ${bought.map((b) => b.name).join(', ')}`.slice(0, 80), category: 'market', paidBy: me?.id }}
            submitLabel="Harcamayı ekle"
            onSubmit={saveExpense}
          />
        )}
      </Sheet>
    </View>
  );
}
