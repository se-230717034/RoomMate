import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../../store';
import { todayISO, uid } from '../../shared';
import { ExpenseForm, type ExpenseDraft } from '../../components/ExpenseForm';
import { Avatar, Btn, C, Empty, Icon, ListItem, Muted, Row, s, Screen, Section, Sheet, T } from '../../ui';

export default function Shopping() {
  const { state, update, me, memberById } = useStore();
  const [name, setName] = useState('');
  const [toExpense, setToExpense] = useState(false);
  const open = state.shopping.filter((x) => !x.done);
  const bought = state.shopping.filter((x) => x.done);

  const add = () => {
    if (!name.trim() || !me) return;
    update((st) => ({ ...st, shopping: [{ id: uid(), name: name.trim(), addedBy: me.id, done: false, createdAt: todayISO() }, ...st.shopping] }));
    setName('');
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
    <Pressable onPress={onPress} hitSlop={10} accessibilityLabel={done ? 'Geri al' : 'Alındı'}>
      <Icon name={done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={done ? C.green : C.faint} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Row>
          <TextInput
            style={[s.input, { flex: 1, minWidth: 0 }]}
            value={name}
            onChangeText={setName}
            placeholder="Ne lazım? ör. Süt"
            placeholderTextColor={C.faint}
            onSubmitEditing={add}
            returnKeyType="done"
          />
          <Btn title="Ekle" onPress={add} disabled={!name.trim()} />
        </Row>

        <View>
          {open.length === 0 ? (
            <Empty icon="cart-outline" text="Alınacak bir şey yok." />
          ) : (
            open.map((x, i) => (
              <ListItem
                key={x.id}
                last={i === open.length - 1}
                left={check(false, () => toggle(x.id))}
                title={x.qty ? `${x.name} · ${x.qty}` : x.name}
                subtitle={`${memberById(x.addedBy)?.name ?? ''} ekledi`}
                right={
                  <Pressable onPress={() => remove(x.id)} hitSlop={10} accessibilityLabel="Sil">
                    <Icon name="close" size={18} color={C.faint} />
                  </Pressable>
                }
              />
            ))
          )}
        </View>

        {bought.length > 0 && (
          <Section title={`Alındı (${bought.length})`}>
            {bought.map((x, i) => (
              <ListItem
                key={x.id}
                last={i === bought.length - 1}
                left={check(true, () => toggle(x.id))}
                title={
                  <T color={C.muted} style={{ textDecorationLine: 'line-through' }}>
                    {x.name}
                  </T>
                }
                right={x.doneBy ? <Avatar member={memberById(x.doneBy)} size={24} /> : undefined}
              />
            ))}
            <View style={{ gap: 10, marginTop: 10 }}>
              <Btn title="Harcama olarak ekle" icon="receipt-outline" onPress={() => setToExpense(true)} />
              <Btn title="Listeden temizle" variant="default" onPress={clearBought} />
              <Muted small>Harcama olarak eklersen tutar herkese bölünür ve alınanlar listeden kalkar.</Muted>
            </View>
          </Section>
        )}
      </Screen>

      <Sheet visible={toExpense} title="Alışverişi harcamaya çevir" onClose={() => setToExpense(false)}>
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
