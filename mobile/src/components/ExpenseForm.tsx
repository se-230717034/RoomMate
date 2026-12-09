import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../store';
import {
  addDays,
  CATEGORIES,
  formatDate,
  formatTL,
  isEqualSplit,
  parseTL,
  splitEqual,
  toInput,
  todayISO,
  type Category,
  type Expense,
} from '../shared';
import { AmountField, Avatar, Btn, C, CATEGORY_ICON, Chips, Disclosure, ErrorText, Field, Icon, Label, Row, s, Segmented, T } from '../ui';

export type ExpenseDraft = Omit<Expense, 'id'>;

/** Günlük harcamalarda en sık kullanılanlar önde */
const EXPENSE_ORDER: Category[] = ['market', 'yemek', 'temizlik', 'internet', 'elektrik', 'su', 'dogalgaz', 'kira', 'aidat', 'diger'];

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Tarih: Bugün / Dün kısayolu, gerekirse elle YYYY-AA-GG */
export function DateField({ value, onChange, label = 'Tarih' }: { value: string; onChange: (v: string) => void; label?: string }) {
  const today = todayISO();
  const yesterday = addDays(today, -1);
  return (
    <View style={{ gap: 8 }}>
      <Label>{label}</Label>
      <Row gap={8}>
        <Chips
          value={value === today ? 'bugun' : value === yesterday ? 'dun' : undefined}
          onChange={(v) => onChange(v === 'bugun' ? today : yesterday)}
          options={[
            { value: 'bugun', label: 'Bugün' },
            { value: 'dun', label: 'Dün' },
          ]}
        />
        <TextInput style={[s.input, { flex: 1, minWidth: 0, paddingVertical: 9 }]} value={value} onChangeText={onChange} placeholder="YYYY-AA-GG" maxLength={10} />
      </Row>
    </View>
  );
}

/**
 * Harcama formu. Varsayılan yol üç adım: tutar, ne için, kim ödedi.
 * Tarih ve bölüşüm kapalı satırlarda durur; çoğu harcamada dokunmaya gerek yok.
 */
export function ExpenseForm({
  initial,
  submitLabel = 'Kaydet',
  onSubmit,
  onDelete,
}: {
  initial?: Partial<Expense>;
  submitLabel?: string;
  onSubmit: (e: ExpenseDraft) => void;
  onDelete?: () => void;
}) {
  const { state, me } = useStore();
  const members = state.members;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [amountStr, setAmountStr] = useState(initial?.amount ? toInput(initial.amount) : '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'market');
  const [paidBy, setPaidBy] = useState(initial?.paidBy ?? me?.id ?? members[0]?.id ?? '');
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [mode, setMode] = useState<'equal' | 'custom'>(initial?.split && !isEqualSplit(initial.split) ? 'custom' : 'equal');
  const [participants, setParticipants] = useState<string[]>(initial?.split?.map((x) => x.memberId) ?? members.map((m) => m.id));
  const [custom, setCustom] = useState<Record<string, string>>(() => Object.fromEntries((initial?.split ?? []).map((x) => [x.memberId, toInput(x.share)])));
  const [openDate, setOpenDate] = useState(false);
  const [openSplit, setOpenSplit] = useState(mode === 'custom');
  const [error, setError] = useState('');

  const amount = parseTL(amountStr);
  const customTotal = members.reduce((t, m) => t + (parseTL(custom[m.id] ?? '') ?? 0), 0);
  const toggle = (id: string) => setParticipants((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const splitSummary =
    mode === 'custom'
      ? 'Kişiye göre tutar'
      : participants.length === members.length
        ? `Herkese eşit${amount ? ` · kişi başı ${formatTL(Math.round(amount / Math.max(participants.length, 1)))}` : ''}`
        : `${participants.length} kişiye eşit`;
  const dateSummary = date === todayISO() ? 'Bugün' : date === addDays(todayISO(), -1) ? 'Dün' : isDate(date) ? formatDate(date) : date;

  const submit = () => {
    if (!amount || amount <= 0) return setError('Tutarı gir (ör. 1.250,50).');
    if (!title.trim()) return setError('Ne için harcandığını yaz.');
    if (!isDate(date)) return setError('Tarih YYYY-AA-GG biçiminde olmalı.');
    let split;
    if (mode === 'equal') {
      if (!participants.length) return setError('En az bir kişi seç.');
      split = splitEqual(amount, members.map((m) => m.id).filter((id) => participants.includes(id)));
    } else {
      split = members.map((m) => ({ memberId: m.id, share: parseTL(custom[m.id] ?? '') ?? 0 })).filter((x) => x.share > 0);
      if (customTotal !== amount) return setError(`Payların toplamı ${formatTL(customTotal)}, tutar ${formatTL(amount)}. Eşit olmalı.`);
    }
    onSubmit({ title: title.trim(), amount, category, paidBy, date, split, note: initial?.note, billId: initial?.billId, billMonth: initial?.billMonth });
  };

  return (
    <>
      <AmountField value={amountStr} onChangeText={setAmountStr} />
      <Field label="Ne için?" value={title} onChangeText={setTitle} placeholder="ör. Haftalık market" />
      <View style={{ gap: 8 }}>
        <Label>Kategori</Label>
        <Chips value={category} onChange={setCategory} options={EXPENSE_ORDER.map((k) => ({ value: k, label: CATEGORIES[k].label, icon: CATEGORY_ICON[k] }))} />
      </View>
      <View style={{ gap: 8 }}>
        <Label>Kim ödedi?</Label>
        <Chips value={paidBy} onChange={setPaidBy} options={members.map((m) => ({ value: m.id, label: m.id === me?.id ? 'Ben' : m.name }))} />
      </View>

      <View>
        <Disclosure label="Tarih" summary={dateSummary} open={openDate} onToggle={() => setOpenDate((o) => !o)}>
          <DateField value={date} onChange={setDate} label="" />
        </Disclosure>
        <Disclosure label="Bölüşüm" summary={splitSummary} open={openSplit} onToggle={() => setOpenSplit((o) => !o)}>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'equal', label: 'Eşit böl' },
              { value: 'custom', label: 'Tutar gir' },
            ]}
          />
          {members.map((m) =>
            mode === 'equal' ? (
              <Pressable key={m.id} onPress={() => toggle(m.id)}>
                <Row style={{ paddingVertical: 6 }}>
                  <Icon name={participants.includes(m.id) ? 'checkbox' : 'square-outline'} color={participants.includes(m.id) ? C.ink : C.faint} />
                  <Avatar member={m} size={26} />
                  <T w="m" style={{ flex: 1 }}>
                    {m.name}
                  </T>
                </Row>
              </Pressable>
            ) : (
              <Row key={m.id}>
                <Avatar member={m} size={26} />
                <T w="m" style={{ flex: 1 }}>
                  {m.name}
                </T>
                <TextInput
                  style={[s.input, { width: 110, paddingVertical: 8, textAlign: 'right' }]}
                  value={custom[m.id] ?? ''}
                  onChangeText={(t) => setCustom((c) => ({ ...c, [m.id]: t }))}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={C.faint}
                />
              </Row>
            ),
          )}
          {mode === 'custom' && (
            <T size={13} color={amount && customTotal !== amount ? C.pinkInk : C.muted} tabular>
              Toplam {formatTL(customTotal)}
              {amount ? ` / ${formatTL(amount)}` : ''}
            </T>
          )}
        </Disclosure>
      </View>

      <ErrorText>{error}</ErrorText>
      <Btn title={submitLabel} onPress={submit} />
      {onDelete && <Btn title="Harcamayı sil" variant="danger" icon="trash-outline" onPress={onDelete} />}
    </>
  );
}
