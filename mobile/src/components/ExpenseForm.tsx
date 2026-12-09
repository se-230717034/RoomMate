import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useStore } from '../store';
import {
  CATEGORIES,
  CATEGORY_KEYS,
  formatTL,
  isEqualSplit,
  parseTL,
  splitEqual,
  toInput,
  todayISO,
  addDays,
  type Category,
  type Expense,
} from '../shared';
import { Avatar, Btn, C, Chips, ErrorText, Field, Label, Muted, Row, s, Segmented } from '../ui';

export type ExpenseDraft = Omit<Expense, 'id'>;

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Tarih için hızlı seçim çipleri + elle YYYY-AA-GG girişi */
export function DateField({ value, onChange, label = 'Tarih' }: { value: string; onChange: (v: string) => void; label?: string }) {
  const today = todayISO();
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <Row gap={8}>
        <Chips
          value={value === today ? 'bugun' : value === addDays(today, -1) ? 'dun' : undefined}
          onChange={(v) => onChange(v === 'bugun' ? today : addDays(today, -1))}
          options={[
            { value: 'bugun', label: 'Bugün' },
            { value: 'dun', label: 'Dün' },
          ]}
        />
        <TextInput style={[s.input, { flex: 1, paddingVertical: 9 }]} value={value} onChangeText={onChange} placeholder="YYYY-AA-GG" maxLength={10} />
      </Row>
    </View>
  );
}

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
  const [note, setNote] = useState(initial?.note ?? '');
  const [mode, setMode] = useState<'equal' | 'custom'>(initial?.split && !isEqualSplit(initial.split) ? 'custom' : 'equal');
  const [participants, setParticipants] = useState<string[]>(initial?.split?.map((x) => x.memberId) ?? members.map((m) => m.id));
  const [custom, setCustom] = useState<Record<string, string>>(() => Object.fromEntries((initial?.split ?? []).map((x) => [x.memberId, toInput(x.share)])));
  const [error, setError] = useState('');

  const amount = parseTL(amountStr);
  const customTotal = members.reduce((t, m) => t + (parseTL(custom[m.id] ?? '') ?? 0), 0);
  const toggle = (id: string) => setParticipants((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const submit = () => {
    if (!title.trim()) return setError('Bir açıklama yaz.');
    if (!amount || amount <= 0) return setError('Geçerli bir tutar gir (ör. 1.250,50).');
    if (!isDate(date)) return setError('Tarih YYYY-AA-GG biçiminde olmalı.');
    let split;
    if (mode === 'equal') {
      if (!participants.length) return setError('En az bir kişi seç.');
      split = splitEqual(amount, members.map((m) => m.id).filter((id) => participants.includes(id)));
    } else {
      split = members.map((m) => ({ memberId: m.id, share: parseTL(custom[m.id] ?? '') ?? 0 })).filter((x) => x.share > 0);
      if (customTotal !== amount) return setError(`Payların toplamı (${formatTL(customTotal)}) tutara (${formatTL(amount)}) eşit olmalı.`);
    }
    onSubmit({
      title: title.trim(),
      amount,
      category,
      paidBy,
      date,
      split,
      note: note.trim() || undefined,
      billId: initial?.billId,
      billMonth: initial?.billMonth,
    });
  };

  return (
    <>
      <Field label="Açıklama" value={title} onChangeText={setTitle} placeholder="ör. Haftalık market" />
      <Field label="Tutar (₺)" value={amountStr} onChangeText={setAmountStr} keyboardType="decimal-pad" placeholder="0,00" style={{ fontSize: 22, fontWeight: '800' }} />
      <Label>Kategori</Label>
      <Chips
        value={category}
        onChange={setCategory}
        options={CATEGORY_KEYS.map((k) => ({ value: k, label: `${CATEGORIES[k].icon} ${CATEGORIES[k].label}`, color: CATEGORIES[k].color }))}
      />
      <Label>Kim ödedi?</Label>
      <Chips value={paidBy} onChange={setPaidBy} options={members.map((m) => ({ value: m.id, label: m.id === me?.id ? `${m.name} (ben)` : m.name, color: m.color }))} />
      <DateField value={date} onChange={setDate} />

      <Label>Nasıl bölünsün?</Label>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'equal', label: 'Eşit böl' },
          { value: 'custom', label: 'Tutar gir' },
        ]}
      />
      <View style={{ gap: 8 }}>
        {members.map((m) => {
          const on = participants.includes(m.id);
          return mode === 'equal' ? (
            <Pressable key={m.id} onPress={() => toggle(m.id)}>
              <Row style={{ borderWidth: 1, borderColor: on ? C.primary : C.line, backgroundColor: on ? C.primarySoft : '#fff', borderRadius: 12, padding: 10 }}>
                <Text style={{ fontSize: 18 }}>{on ? '☑️' : '⬜'}</Text>
                <Avatar member={m} size={24} />
                <Text style={{ flex: 1, fontWeight: '600', color: C.text }}>{m.name}</Text>
                <Muted small>{on && amount ? `≈ ${formatTL(Math.round(amount / participants.length))}` : on ? '' : 'katılmıyor'}</Muted>
              </Row>
            </Pressable>
          ) : (
            <Row key={m.id} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 8, backgroundColor: '#fff' }}>
              <Avatar member={m} size={24} />
              <Text style={{ flex: 1, fontWeight: '600', color: C.text }}>{m.name}</Text>
              <TextInput
                style={[s.input, { width: 110, paddingVertical: 8, textAlign: 'right' }]}
                value={custom[m.id] ?? ''}
                onChangeText={(t) => setCustom((c) => ({ ...c, [m.id]: t }))}
                keyboardType="decimal-pad"
                placeholder="0,00"
              />
            </Row>
          );
        })}
        {mode === 'custom' && (
          <Text style={{ color: amount && customTotal !== amount ? C.warn : C.muted }}>
            Toplam: {formatTL(customTotal)} {amount ? `/ ${formatTL(amount)}` : ''}
          </Text>
        )}
      </View>
      <Field label="Not (isteğe bağlı)" value={note} onChangeText={setNote} placeholder="Fiş, detay..." />
      <ErrorText>{error}</ErrorText>
      <Btn title={submitLabel} onPress={submit} />
      {onDelete && <Btn title="Harcamayı sil" variant="danger" onPress={onDelete} />}
    </>
  );
}
