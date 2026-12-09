import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useStore } from '../../../store';
import { CATEGORIES, CATEGORY_KEYS, currentMonthKey, formatDate, formatTL, monthKey, uid, type Category, type Expense } from '../../../shared';
import { ExpenseForm, type ExpenseDraft } from '../../../components/ExpenseForm';
import { Fab, MonthNav } from '../../../components/common';
import { B, Btn, C, Card, confirmAsync, Empty, H2, IconBox, ListItem, Muted, Row, Screen, Sheet, Stat } from '../../../ui';

export default function Expenses() {
  const { state, update, me, memberById } = useStore();
  const [month, setMonth] = useState(currentMonthKey());
  const [cat, setCat] = useState<Category | null>(null);
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);

  const monthItems = useMemo(
    () => state.expenses.filter((e) => monthKey(e.date) === month).sort((a, b) => b.date.localeCompare(a.date)),
    [state.expenses, month],
  );
  const items = cat ? monthItems.filter((e) => e.category === cat) : monthItems;
  const total = monthItems.reduce((t, e) => t + e.amount, 0);
  const myShare = monthItems.reduce((t, e) => t + (e.split.find((x) => x.memberId === me?.id)?.share ?? 0), 0);
  const byCat = CATEGORY_KEYS.map((k) => ({ k, sum: monthItems.filter((e) => e.category === k).reduce((t, e) => t + e.amount, 0) }))
    .filter((x) => x.sum > 0)
    .sort((a, b) => b.sum - a.sum);

  const save = (draft: ExpenseDraft) => {
    const target = editing;
    update((s) =>
      target && target !== 'new'
        ? { ...s, expenses: s.expenses.map((e) => (e.id === target.id ? { ...draft, id: target.id } : e)) }
        : { ...s, expenses: [...s.expenses, { ...draft, id: uid() }] },
    );
    setEditing(null);
  };

  const remove = async (e: Expense) => {
    if (!(await confirmAsync(`"${e.title}" silinsin mi? Bakiyeler yeniden hesaplanır.`, 'Sil', true))) return;
    update((s) => ({ ...s, expenses: s.expenses.filter((x) => x.id !== e.id) }));
    setEditing(null);
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <MonthNav month={month} onChange={setMonth} />
        <Row gap={10}>
          <Stat label="Ay toplamı" value={formatTL(total)} sub={`${monthItems.length} harcama`} />
          <Stat label="Senin payın" value={formatTL(myShare)} />
        </Row>

        {byCat.length > 0 && (
          <Card>
            <H2>Kategori dağılımı</H2>
            <View style={{ flexDirection: 'row', height: 12, borderRadius: 99, overflow: 'hidden', marginVertical: 10, backgroundColor: '#eef0f6' }}>
              {byCat.map(({ k, sum }) => (
                <View key={k} style={{ width: `${(sum / total) * 100}%`, backgroundColor: CATEGORIES[k].color }} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {byCat.map(({ k, sum }) => (
                <Pressable
                  key={k}
                  onPress={() => setCat(cat === k ? null : k)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: cat === k ? C.primary : C.line, backgroundColor: cat === k ? C.primarySoft : '#fff', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 }}
                >
                  <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: CATEGORIES[k].color }} />
                  <Text style={{ fontSize: 12, color: C.text }}>
                    {CATEGORIES[k].label} <Text style={{ fontWeight: '800' }}>{formatTL(sum)}</Text>
                  </Text>
                </Pressable>
              ))}
            </View>
          </Card>
        )}

        <Card>
          {items.length === 0 ? (
            <Empty icon="🧾" text="Bu ay için harcama yok.">
              <Btn title="İlk harcamayı ekle" onPress={() => setEditing('new')} />
            </Empty>
          ) : (
            items.map((e, i) => {
              const mine = e.split.find((x) => x.memberId === me?.id)?.share ?? 0;
              return (
                <ListItem
                  key={e.id}
                  last={i === items.length - 1}
                  onPress={() => setEditing(e)}
                  left={<IconBox icon={CATEGORIES[e.category].icon} color={CATEGORIES[e.category].color} />}
                  title={e.title}
                  subtitle={`${formatDate(e.date)} · ${memberById(e.paidBy)?.name ?? ''} ödedi · ${e.split.length} kişi`}
                  right={
                    <View style={{ alignItems: 'flex-end' }}>
                      <B>{formatTL(e.amount)}</B>
                      <Muted small>{mine ? `payın ${formatTL(mine)}` : 'dahil değilsin'}</Muted>
                    </View>
                  }
                />
              );
            })
          )}
        </Card>
      </Screen>

      <Fab onPress={() => setEditing('new')} />

      <Sheet visible={!!editing} title={editing === 'new' ? 'Yeni harcama' : 'Harcamayı düzenle'} onClose={() => setEditing(null)}>
        {editing && (
          <ExpenseForm
            initial={editing === 'new' ? undefined : editing}
            onSubmit={save}
            onDelete={editing !== 'new' ? () => remove(editing) : undefined}
          />
        )}
      </Sheet>
    </View>
  );
}
