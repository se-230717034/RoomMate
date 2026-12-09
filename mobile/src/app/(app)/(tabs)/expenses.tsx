import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useStore } from '../../../store';
import { currentMonthKey, formatDate, formatTL, monthKey, uid, type Expense } from '../../../shared';
import { ExpenseForm, type ExpenseDraft } from '../../../components/ExpenseForm';
import { MonthNav } from '../../../components/MonthNav';
import { Btn, C, CategoryIcon, confirmAsync, Empty, Fab, ListItem, Muted, Screen, Sheet, T } from '../../../ui';

export default function Expenses() {
  const { state, update, me, memberById } = useStore();
  const [month, setMonth] = useState(currentMonthKey());
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);

  const items = useMemo(
    () => state.expenses.filter((e) => monthKey(e.date) === month).sort((a, b) => b.date.localeCompare(a.date)),
    [state.expenses, month],
  );
  const total = items.reduce((t, e) => t + e.amount, 0);
  const myShare = items.reduce((t, e) => t + (e.split.find((x) => x.memberId === me?.id)?.share ?? 0), 0);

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
        <View style={{ gap: 14 }}>
          <MonthNav month={month} onChange={setMonth} />
          <View>
            <Muted small>Evin toplam harcaması</Muted>
            <T size={38} w="x" tabular style={{ letterSpacing: -1, lineHeight: 44 }}>
              {formatTL(total)}
            </T>
            <Muted>
              Senin payın <T w="s">{formatTL(myShare)}</T> · {items.length} harcama
            </Muted>
          </View>
        </View>

        <View>
          {items.length === 0 ? (
            <Empty icon="receipt-outline" text="Bu ay henüz harcama yok.">
              <Btn title="Harcama ekle" icon="add" small onPress={() => setEditing('new')} />
            </Empty>
          ) : (
            items.map((e, i) => {
              const mine = e.split.find((x) => x.memberId === me?.id)?.share ?? 0;
              return (
                <ListItem
                  key={e.id}
                  last={i === items.length - 1}
                  onPress={() => setEditing(e)}
                  left={<CategoryIcon category={e.category} />}
                  title={e.title}
                  subtitle={`${formatDate(e.date)} · ${memberById(e.paidBy)?.name ?? ''} ödedi`}
                  right={
                    <View style={{ alignItems: 'flex-end' }}>
                      <T w="s" tabular>
                        {formatTL(e.amount)}
                      </T>
                      <T size={13} color={C.muted} tabular>
                        {mine ? `payın ${formatTL(mine)}` : 'dahil değilsin'}
                      </T>
                    </View>
                  }
                />
              );
            })
          )}
        </View>
      </Screen>

      <Fab label="Harcama" onPress={() => setEditing('new')} />

      <Sheet visible={!!editing} title={editing === 'new' ? 'Yeni harcama' : 'Harcamayı düzenle'} onClose={() => setEditing(null)}>
        {editing && (
          <ExpenseForm
            initial={editing === 'new' ? undefined : editing}
            submitLabel={editing === 'new' ? 'Harcamayı ekle' : 'Kaydet'}
            onSubmit={save}
            onDelete={editing !== 'new' ? () => remove(editing) : undefined}
          />
        )}
      </Sheet>
    </View>
  );
}
