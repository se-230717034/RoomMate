import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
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
import { Fab, MonthNav } from '../../../components/common';
import { Avatar, Badge, Btn, C, Card, Chips, confirmAsync, Empty, ErrorText, Field, IconBox, Label, Muted, Row, s, Screen, Sheet, Stat } from '../../../ui';

export default function Bills() {
  const { state, update, memberById } = useStore();
  const [month, setMonth] = useState(currentMonthKey());
  const [editing, setEditing] = useState<RecurringBill | 'new' | null>(null);
  const [paying, setPaying] = useState<RecurringBill | null>(null);

  const bills = [...state.bills].sort((a, b) => Number(b.active) - Number(a.active) || a.dueDay - b.dueDay);
  const active = bills.filter((b) => b.active);
  const statuses = active.map((b) => billStatus(b, month, state.expenses));
  const paidTotal = statuses.reduce((t, st) => t + (st.kind === 'paid' ? st.expense.amount : 0), 0);
  const expected = active.reduce((t, b, i) => t + (statuses[i].kind === 'paid' ? (statuses[i] as { expense: { amount: number } }).expense.amount : b.amount), 0);

  const saveBill = (b: RecurringBill) => {
    update((st) => ({ ...st, bills: st.bills.some((x) => x.id === b.id) ? st.bills.map((x) => (x.id === b.id ? b : x)) : [...st.bills, b] }));
    setEditing(null);
  };
  const removeBill = async (b: RecurringBill) => {
    if (!(await confirmAsync(`"${b.title}" silinsin mi? Geçmiş ödemeler harcamalarda kalır.`, 'Sil', true))) return;
    update((st) => ({ ...st, bills: st.bills.filter((x) => x.id !== b.id) }));
    setEditing(null);
  };
  const undo = async (expenseId: string) => {
    if (!(await confirmAsync('Bu ayın ödeme kaydı geri alınsın mı?', 'Geri al', true))) return;
    update((st) => ({ ...st, expenses: st.expenses.filter((e) => e.id !== expenseId) }));
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <MonthNav month={month} onChange={setMonth} />
        <Row gap={10}>
          <Stat label="Bu ay beklenen" value={formatTL(expected)} sub={`${active.length} ödeme`} />
          <Stat label="Ödenen" value={formatTL(paidTotal)} color={C.pos} sub={`${statuses.filter((x) => x.kind === 'paid').length}/${active.length} tamam`} />
        </Row>

        {bills.length === 0 && (
          <Card>
            <Empty icon="🏠" text="Kira, aidat, elektrik, su, doğalgaz, internet gibi aylık ödemeleri ekle.">
              <Btn title="İlk ödemeyi tanımla" onPress={() => setEditing('new')} />
            </Empty>
          </Card>
        )}

        {bills.map((b) => {
          const st = billStatus(b, month, state.expenses);
          const preview = splitByWeights(st.kind === 'paid' ? st.expense.amount : b.amount, b.weights);
          return (
            <Card key={b.id} style={{ gap: 12, opacity: b.active ? 1 : 0.55 }}>
              <Row>
                <IconBox icon={CATEGORIES[b.category].icon} color={CATEGORIES[b.category].color} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: C.text }}>{b.title}</Text>
                  <Muted small>Ayın {b.dueDay}. günü · {memberById(b.payerId)?.name} öder</Muted>
                </View>
                <Btn title="Düzenle" variant="ghost" small onPress={() => setEditing(b)} />
              </Row>
              <Text style={{ fontSize: 24, fontWeight: '800', color: C.text }}>
                {formatTL(st.kind === 'paid' ? st.expense.amount : b.amount)}
                {st.kind !== 'paid' && b.category !== 'kira' && b.category !== 'aidat' ? <Text style={{ fontSize: 13, color: C.muted, fontWeight: '400' }}> tahmini</Text> : null}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {preview.map((p) => (
                  <Row key={p.memberId} gap={5} style={{ backgroundColor: '#f6f6fb', borderRadius: 99, paddingRight: 10, padding: 3 }}>
                    <Avatar member={memberById(p.memberId)} size={20} />
                    <Text style={{ fontSize: 12, color: C.text }}>{formatTL(p.share)}</Text>
                  </Row>
                ))}
              </View>
              {!b.active ? (
                <Badge text="Pasif" />
              ) : st.kind === 'paid' ? (
                <Row style={{ justifyContent: 'space-between' }}>
                  <Badge text={`✓ ${formatDate(st.expense.date)} ödendi`} tone="ok" />
                  <Btn title="Geri al" variant="ghost" small onPress={() => undo(st.expense.id)} />
                </Row>
              ) : (
                <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <Badge text={`${formatDate(st.dueDate)} · ${relativeDays(st.days)}`} tone={st.kind === 'overdue' ? 'bad' : st.days <= 3 ? 'warn' : 'default'} />
                  <Btn title="Ödendi işaretle" small onPress={() => setPaying(b)} />
                </Row>
              )}
            </Card>
          );
        })}
      </Screen>

      <Fab onPress={() => setEditing('new')} />

      <Sheet visible={!!editing} title={editing === 'new' ? 'Yeni tekrarlayan ödeme' : 'Ödemeyi düzenle'} onClose={() => setEditing(null)}>
        {editing && <BillForm initial={editing === 'new' ? undefined : editing} onSubmit={saveBill} onDelete={editing !== 'new' ? () => removeBill(editing) : undefined} />}
      </Sheet>
      <Sheet visible={!!paying} title={paying ? `${paying.title} · ${monthLabel(month)}` : ''} onClose={() => setPaying(null)}>
        {paying && <PayForm bill={paying} month={month} onDone={() => setPaying(null)} />}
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
  const [active, setActive] = useState(initial?.active ?? true);
  const [error, setError] = useState('');

  const numWeights = Object.fromEntries(Object.entries(weights).map(([k, v]) => [k, Math.max(0, Number(v.replace(',', '.')) || 0)]));
  const amount = parseTL(amountStr) ?? 0;
  const preview = splitByWeights(amount, numWeights);

  const submit = () => {
    const day = Number(dueDay);
    if (!title.trim()) return setError('Bir isim gir (ör. Kira).');
    if (amount <= 0) return setError('Aylık tutarı gir. Değişken faturalarda tahmini yazabilirsin.');
    if (!Number.isInteger(day) || day < 1 || day > 28) return setError('Son ödeme günü 1 ile 28 arasında olmalı.');
    if (!Object.values(numWeights).some((w) => w > 0)) return setError('En az bir kişi ödemeye katılmalı.');
    onSubmit({ id: initial?.id ?? uid(), title: title.trim(), category, amount, dueDay: day, payerId, weights: numWeights, active });
  };

  return (
    <>
      <Label>Kategori</Label>
      <Chips
        value={category}
        onChange={(c) => {
          setCategory(c);
          if (!title) setTitle(CATEGORIES[c].label);
        }}
        options={CATEGORY_KEYS.map((k) => ({ value: k, label: `${CATEGORIES[k].icon} ${CATEGORIES[k].label}`, color: CATEGORIES[k].color }))}
      />
      <Field label="İsim" value={title} onChangeText={setTitle} placeholder="ör. Kira" />
      <Row>
        <Field label="Aylık tutar (₺)" value={amountStr} onChangeText={setAmountStr} keyboardType="decimal-pad" placeholder="0,00" style={{ flex: 1 }} />
        <Field label="Son gün (1-28)" value={dueDay} onChangeText={setDueDay} keyboardType="number-pad" maxLength={2} style={{ flex: 1 }} />
      </Row>
      <Label>Genelde kim öder?</Label>
      <Chips value={payerId} onChange={setPayerId} options={state.members.map((m) => ({ value: m.id, label: m.name, color: m.color }))} />
      <Label>Paylaşım oranları</Label>
      <Muted small>1 = eşit pay. Büyük oda için 1,5 ya da 2; katılmayan için 0 yaz.</Muted>
      {state.members.map((m) => (
        <Row key={m.id} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 8, backgroundColor: '#fff' }}>
          <Avatar member={m} size={24} />
          <Text style={{ flex: 1, fontWeight: '600', color: C.text }}>{m.name}</Text>
          <Muted small>{formatTL(preview.find((p) => p.memberId === m.id)?.share ?? 0)}</Muted>
          <TextInput
            style={[s.input, { width: 64, paddingVertical: 8, textAlign: 'center' }]}
            value={weights[m.id]}
            onChangeText={(t) => setWeights((w) => ({ ...w, [m.id]: t }))}
            keyboardType="decimal-pad"
          />
        </Row>
      ))}
      <Label>Durum</Label>
      <Chips
        value={active ? 'on' : 'off'}
        onChange={(v) => setActive(v === 'on')}
        options={[
          { value: 'on', label: 'Aktif (her ay takip et)' },
          { value: 'off', label: 'Pasif' },
        ]}
      />
      <ErrorText>{error}</ErrorText>
      <Btn title="Kaydet" onPress={submit} />
      {onDelete && <Btn title="Sil" variant="danger" onPress={onDelete} />}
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
      expenses: [
        ...st.expenses,
        { id: uid(), title: `${bill.title} – ${monthLabel(month)}`, amount, category: bill.category, paidBy: payerId, date, split, billId: bill.id, billMonth: month },
      ],
    }));
    onDone();
  };

  return (
    <>
      <Field label="Ödenen tutar (₺)" value={amountStr} onChangeText={setAmountStr} keyboardType="decimal-pad" style={{ fontSize: 22, fontWeight: '800' }} />
      <Label>Kim ödedi?</Label>
      <Chips value={payerId} onChange={setPayerId} options={state.members.map((m) => ({ value: m.id, label: m.name, color: m.color }))} />
      <DateField value={date} onChange={setDate} label="Ödeme tarihi" />
      <Card style={{ padding: 12 }}>
        {split.map((p, i) => (
          <Row key={p.memberId} style={{ paddingVertical: 6, borderBottomWidth: i === split.length - 1 ? 0 : 1, borderColor: C.line }}>
            <Avatar member={memberById(p.memberId)} size={24} />
            <Text style={{ flex: 1, color: C.text }}>{memberById(p.memberId)?.name}</Text>
            <Text style={{ fontWeight: '800', color: C.text }}>{formatTL(p.share)}</Text>
          </Row>
        ))}
      </Card>
      <Muted small>Kaydedince harcamalara eklenir, herkesin borcu otomatik güncellenir.</Muted>
      <ErrorText>{error}</ErrorText>
      <Btn title="Ödendi olarak kaydet" onPress={submit} />
    </>
  );
}
