import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useStore } from '../../../store';
import {
  billStatus,
  CATEGORIES,
  CATEGORY_KEYS,
  currentMonthKey,
  formatDate,
  formatTL,
  monthLabel,
  parseTL,
  relativeDays,
  splitByWeights,
  toInput,
  todayISO,
  uid,
  type Category,
  type RecurringBill,
} from '../../../shared';
import { DateField } from '../../../components/ExpenseForm';
import { MonthNav } from '../../../components/MonthNav';
import {
  AmountField,
  Avatar,
  Badge,
  Btn,
  C,
  CATEGORY_ICON,
  CategoryIcon,
  Chips,
  confirmAsync,
  Disclosure,
  Empty,
  ErrorText,
  Fab,
  Field,
  Label,
  ListItem,
  Muted,
  Row,
  s,
  Screen,
  Sheet,
  T,
} from '../../../ui';

type Open = { bill: RecurringBill; mode: 'pay' | 'edit' } | { bill: null; mode: 'edit' } | null;

export default function Bills() {
  const { state, update, memberById } = useStore();
  const [month, setMonth] = useState(currentMonthKey());
  const [open, setOpen] = useState<Open>(null);

  const bills = [...state.bills].filter((b) => b.active).sort((a, b) => a.dueDay - b.dueDay);
  const inactive = state.bills.filter((b) => !b.active);
  const rows = bills.map((b) => ({ bill: b, st: billStatus(b, month, state.expenses) }));
  const paidCount = rows.filter((r) => r.st.kind === 'paid').length;
  const remaining = rows.reduce((t, r) => t + (r.st.kind === 'paid' ? 0 : r.bill.amount), 0);

  const saveBill = (b: RecurringBill) => {
    update((st) => ({ ...st, bills: st.bills.some((x) => x.id === b.id) ? st.bills.map((x) => (x.id === b.id ? b : x)) : [...st.bills, b] }));
    setOpen(null);
  };
  const removeBill = async (b: RecurringBill) => {
    if (!(await confirmAsync(`"${b.title}" silinsin mi? Geçmiş ödemeler harcamalarda kalır.`, 'Sil', true))) return;
    update((st) => ({ ...st, bills: st.bills.filter((x) => x.id !== b.id) }));
    setOpen(null);
  };
  const undo = async (expenseId: string) => {
    if (!(await confirmAsync('Bu ayın ödeme kaydı geri alınsın mı?', 'Geri al', true))) return;
    update((st) => ({ ...st, expenses: st.expenses.filter((e) => e.id !== expenseId) }));
  };

  const current = open?.bill ? rows.find((r) => r.bill.id === open.bill!.id) : undefined;

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={{ gap: 14 }}>
          <MonthNav month={month} onChange={setMonth} />
          <View>
            <Muted small>Bu ay kalan</Muted>
            <T size={38} w="x" tabular style={{ letterSpacing: -1, lineHeight: 44 }}>
              {formatTL(remaining)}
            </T>
            <Muted>
              {paidCount} / {bills.length} ödeme yapıldı
            </Muted>
            {/* İlerleme şeridi: her ödeme bir parça */}
            <Row gap={4} style={{ marginTop: 12 }}>
              {rows.map((r) => (
                <View key={r.bill.id} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: r.st.kind === 'paid' ? C.green : r.st.kind === 'overdue' ? C.pink : C.line }} />
              ))}
            </Row>
          </View>
        </View>

        <View>
          {bills.length === 0 ? (
            <Empty icon="calendar-outline" text="Kira, aidat, elektrik gibi aylık ödemeleri ekle; her ay hatırlatılsın ve otomatik bölünsün.">
              <Btn title="Ödeme tanımla" icon="add" small onPress={() => setOpen({ bill: null, mode: 'edit' })} />
            </Empty>
          ) : (
            rows.map(({ bill, st }, i) => (
              <ListItem
                key={bill.id}
                last={i === rows.length - 1}
                onPress={() => setOpen({ bill, mode: 'pay' })}
                left={<CategoryIcon category={bill.category} tone={st.kind === 'paid' ? 'green' : st.kind === 'overdue' ? 'pink' : 'plain'} />}
                title={bill.title}
                subtitle={`Her ayın ${bill.dueDay}. günü · ${memberById(bill.payerId)?.name ?? ''} öder`}
                right={
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <T w="s" tabular>
                      {formatTL(st.kind === 'paid' ? st.expense.amount : bill.amount)}
                    </T>
                    {st.kind === 'paid' ? (
                      <Badge text="Ödendi" tone="ok" />
                    ) : (
                      <Badge text={relativeDays(st.days)} tone={st.kind === 'overdue' ? 'bad' : st.days <= 3 ? 'warn' : 'default'} />
                    )}
                  </View>
                }
              />
            ))
          )}
          {inactive.length > 0 && (
            <Muted small>
              Pasif: {inactive.map((b) => b.title).join(', ')}
            </Muted>
          )}
        </View>
      </Screen>

      <Fab label="Ödeme tanımla" onPress={() => setOpen({ bill: null, mode: 'edit' })} />

      <Sheet
        visible={!!open}
        title={!open ? '' : open.mode === 'edit' ? (open.bill ? 'Ödemeyi düzenle' : 'Yeni aylık ödeme') : `${open.bill.title} · ${monthLabel(month)}`}
        onClose={() => setOpen(null)}
      >
        {open?.mode === 'edit' && (
          <BillForm initial={open.bill ?? undefined} onSubmit={saveBill} onDelete={open.bill ? () => removeBill(open.bill!) : undefined} />
        )}
        {open?.mode === 'pay' && current && (
          <>
            {current.st.kind === 'paid' ? (
              <View style={{ gap: 14 }}>
                <Badge text={`${formatDate(current.st.expense.date)} tarihinde ödendi`} tone="ok" />
                <T size={34} w="x" tabular>
                  {formatTL(current.st.expense.amount)}
                </T>
                <Muted>{memberById(current.st.expense.paidBy)?.name} ödedi ve herkesin payı bakiyelere işlendi.</Muted>
                <Btn
                  title="Ödemeyi geri al"
                  variant="danger"
                  onPress={() => {
                    const id = (current.st as { expense: { id: string } }).expense.id;
                    setOpen(null);
                    undo(id);
                  }}
                />
              </View>
            ) : (
              <PayForm bill={current.bill} month={month} onDone={() => setOpen(null)} />
            )}
            <Btn title="Bu ödemenin ayarları" variant="ghost" icon="settings-outline" onPress={() => setOpen({ bill: current.bill, mode: 'edit' })} />
          </>
        )}
      </Sheet>
    </View>
  );
}

function BillForm({ initial, onSubmit, onDelete }: { initial?: RecurringBill; onSubmit: (b: RecurringBill) => void; onDelete?: () => void }) {
  const { state, me } = useStore();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'kira');
  const [amountStr, setAmountStr] = useState(initial ? toInput(initial.amount) : '');
  const [dueDay, setDueDay] = useState(String(initial?.dueDay ?? 5));
  const [payerId, setPayerId] = useState(initial?.payerId ?? me?.id ?? state.members[0]?.id ?? '');
  const [weights, setWeights] = useState<Record<string, string>>(() =>
    Object.fromEntries(state.members.map((m) => [m.id, String(initial ? initial.weights[m.id] ?? 0 : 1).replace('.', ',')])),
  );
  const [openShare, setOpenShare] = useState(false);
  const [error, setError] = useState('');

  const numWeights = Object.fromEntries(Object.entries(weights).map(([k, v]) => [k, Math.max(0, Number(v.replace(',', '.')) || 0)]));
  const amount = parseTL(amountStr) ?? 0;
  const preview = splitByWeights(amount, numWeights);
  const values = Object.values(numWeights);
  const equal = values.every((w) => w === values[0]) && values[0] > 0;

  const submit = () => {
    const day = Number(dueDay);
    if (amount <= 0) return setError('Aylık tutarı gir. Fatura değişkense tahmini yaz.');
    if (!title.trim()) return setError('Bir isim gir (ör. Kira).');
    if (!Number.isInteger(day) || day < 1 || day > 28) return setError('Son ödeme günü 1 ile 28 arasında olmalı.');
    if (!values.some((w) => w > 0)) return setError('En az bir kişi ödemeye katılmalı.');
    onSubmit({ id: initial?.id ?? uid(), title: title.trim(), category, amount, dueDay: day, payerId, weights: numWeights, active: initial?.active ?? true });
  };

  return (
    <>
      <View style={{ gap: 8 }}>
        <Label>Tür</Label>
        <Chips
          value={category}
          onChange={(c) => {
            setCategory(c);
            if (!title || CATEGORY_KEYS.some((k) => CATEGORIES[k].label === title)) setTitle(CATEGORIES[c].label);
          }}
          options={CATEGORY_KEYS.filter((k) => !['market', 'yemek', 'temizlik'].includes(k)).map((k) => ({ value: k, label: CATEGORIES[k].label, icon: CATEGORY_ICON[k] }))}
        />
      </View>
      <AmountField label="Aylık tutar" value={amountStr} onChangeText={setAmountStr} />
      <Row>
        <Field label="İsim" value={title} onChangeText={setTitle} placeholder="ör. Kira" style={{ flex: 2 }} />
        <Field label="Ayın kaçında?" value={dueDay} onChangeText={setDueDay} keyboardType="number-pad" maxLength={2} style={{ flex: 1 }} />
      </Row>
      <View style={{ gap: 8 }}>
        <Label>Kim öder?</Label>
        <Chips value={payerId} onChange={setPayerId} options={state.members.map((m) => ({ value: m.id, label: m.name }))} />
      </View>
      <Disclosure label="Paylaşım" summary={equal ? 'Herkese eşit' : 'Kişiye göre oran'} open={openShare} onToggle={() => setOpenShare((o) => !o)}>
        <Muted small>1 eşit pay demek. Büyük odadaki kişi için 1,5 yaz; katılmayan için 0.</Muted>
        {state.members.map((m) => (
          <Row key={m.id}>
            <Avatar member={m} size={26} />
            <T w="m" style={{ flex: 1 }}>
              {m.name}
            </T>
            <T size={13} color={C.muted} tabular>
              {formatTL(preview.find((p) => p.memberId === m.id)?.share ?? 0)}
            </T>
            <TextInput
              style={[s.input, { width: 60, paddingVertical: 8, textAlign: 'center' }]}
              value={weights[m.id]}
              onChangeText={(t) => setWeights((w) => ({ ...w, [m.id]: t }))}
              keyboardType="decimal-pad"
            />
          </Row>
        ))}
      </Disclosure>
      <ErrorText>{error}</ErrorText>
      <Btn title="Kaydet" onPress={submit} />
      {onDelete && <Btn title="Bu ödemeyi sil" variant="danger" icon="trash-outline" onPress={onDelete} />}
    </>
  );
}

function PayForm({ bill, month, onDone }: { bill: RecurringBill; month: string; onDone: () => void }) {
  const { state, update, memberById } = useStore();
  const [amountStr, setAmountStr] = useState(toInput(bill.amount));
  const [payerId, setPayerId] = useState(bill.payerId);
  const [date, setDate] = useState(month === currentMonthKey() ? todayISO() : `${month}-${String(bill.dueDay).padStart(2, '0')}`);
  const [error, setError] = useState('');
  const amount = parseTL(amountStr) ?? 0;
  const split = splitByWeights(amount, bill.weights);

  const submit = () => {
    if (amount <= 0) return setError('Geçerli bir tutar gir.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Tarih YYYY-AA-GG biçiminde olmalı.');
    update((st) => ({
      ...st,
      expenses: [...st.expenses, { id: uid(), title: `${bill.title} – ${monthLabel(month)}`, amount, category: bill.category, paidBy: payerId, date, split, billId: bill.id, billMonth: month }],
    }));
    onDone();
  };

  return (
    <>
      <AmountField label="Ödenen tutar" value={amountStr} onChangeText={setAmountStr} />
      <View style={{ gap: 8 }}>
        <Label>Kim ödedi?</Label>
        <Chips value={payerId} onChange={setPayerId} options={state.members.map((m) => ({ value: m.id, label: m.name }))} />
      </View>
      <DateField value={date} onChange={setDate} label="Ödeme tarihi" />
      <View>
        <Label>Kişi başı</Label>
        {split.map((p, i) => (
          <ListItem
            key={p.memberId}
            last={i === split.length - 1}
            left={<Avatar member={memberById(p.memberId)} size={28} />}
            title={memberById(p.memberId)?.name ?? ''}
            right={
              <T w="s" tabular>
                {formatTL(p.share)}
              </T>
            }
          />
        ))}
      </View>
      <ErrorText>{error}</ErrorText>
      <Btn title="Ödendi olarak kaydet" variant="green" icon="checkmark" onPress={submit} />
    </>
  );
}
