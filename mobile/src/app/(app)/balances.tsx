import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useStore } from '../../store';
import { computeBalances, formatDate, formatTL, parseTL, simplifyDebts, toInput, todayISO, uid, type Transfer } from '../../shared';
import { DateField } from '../../components/ExpenseForm';
import { AmountField, Avatar, Btn, C, Chips, confirmAsync, Empty, ErrorText, Field, Label, ListItem, Muted, Row, Screen, Section, Sheet, T } from '../../ui';

export default function Balances() {
  const { state, update, me, memberById } = useStore();
  const [paying, setPaying] = useState<Partial<Transfer> | null>(null);

  const balances = useMemo(() => computeBalances(state.members, state.expenses, state.payments), [state]);
  const transfers = useMemo(() => simplifyDebts(balances), [balances]);
  const maxAbs = Math.max(1, ...Object.values(balances).map(Math.abs));
  const payments = [...state.payments].sort((a, b) => b.date.localeCompare(a.date));

  const removePayment = async (id: string) => {
    if (!(await confirmAsync('Bu ödeme kaydı silinsin mi?', 'Sil', true))) return;
    update((s) => ({ ...s, payments: s.payments.filter((p) => p.id !== id) }));
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Section title="Kim ne durumda">
          {/* Ortadan iki yana açılan çubuklar: sağ alacak, sol borç */}
          <View style={{ gap: 14, marginTop: 4 }}>
            {state.members.map((m) => {
              const v = balances[m.id] ?? 0;
              const w = `${(Math.abs(v) / maxAbs) * 50}%` as const;
              return (
                <View key={m.id} style={{ gap: 6 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Row gap={8}>
                      <Avatar member={m} size={26} />
                      <T w="m">{m.id === me?.id ? `${m.name} (sen)` : m.name}</T>
                    </Row>
                    <T w="b" tabular color={v > 0 ? C.greenDeep : v < 0 ? C.pinkInk : C.muted}>
                      {v > 0 ? '+' : v < 0 ? '−' : ''}
                      {formatTL(Math.abs(v))}
                    </T>
                  </Row>
                  <View style={{ height: 10, backgroundColor: C.surface, borderRadius: 3, overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, backgroundColor: C.faint }} />
                    <View style={{ position: 'absolute', top: 0, bottom: 0, width: w, backgroundColor: v >= 0 ? C.green : C.pink, ...(v >= 0 ? { left: '50%' } : { right: '50%' }) }} />
                  </View>
                </View>
              );
            })}
          </View>
        </Section>

        <Section title="Ödeşmek için">
          <Muted small>Borçlar en az sayıda ödemeyle kapanacak şekilde sadeleştirildi.</Muted>
          {transfers.length === 0 ? (
            <Empty icon="checkmark-done-outline" text="Herkes ödeşik." />
          ) : (
            transfers.map((t, i) => (
              <ListItem
                key={i}
                last={i === transfers.length - 1}
                left={<Avatar member={memberById(t.from)} />}
                title={`${memberById(t.from)?.name} → ${memberById(t.to)?.name}`}
                subtitle={
                  <T w="s" tabular color={t.from === me?.id ? C.pinkInk : t.to === me?.id ? C.greenDeep : C.ink}>
                    {formatTL(t.amount)}
                  </T>
                }
                right={<Btn title="Ödendi" small variant="default" onPress={() => setPaying(t)} />}
              />
            ))
          )}
        </Section>

        <Section title="Ödeme geçmişi" action="Ödeme ekle" onAction={() => setPaying({ from: me?.id })}>
          {payments.length === 0 ? (
            <Muted>Henüz ödeme kaydı yok.</Muted>
          ) : (
            payments.map((p, i) => (
              <ListItem
                key={p.id}
                last={i === payments.length - 1}
                onPress={() => removePayment(p.id)}
                left={<Avatar member={memberById(p.from)} size={28} />}
                title={`${memberById(p.from)?.name ?? '?'} → ${memberById(p.to)?.name ?? '?'}`}
                subtitle={`${formatDate(p.date)}${p.note ? ` · ${p.note}` : ''}`}
                right={
                  <T w="s" tabular>
                    {formatTL(p.amount)}
                  </T>
                }
              />
            ))
          )}
        </Section>
      </Screen>

      <Sheet visible={!!paying} title="Ödeme kaydet" onClose={() => setPaying(null)}>
        {paying && <PaymentForm initial={paying} onDone={() => setPaying(null)} />}
      </Sheet>
    </View>
  );
}

function PaymentForm({ initial, onDone }: { initial: Partial<Transfer>; onDone: () => void }) {
  const { state, update } = useStore();
  const [from, setFrom] = useState(initial.from ?? state.members[0]?.id ?? '');
  const [to, setTo] = useState(initial.to ?? state.members.find((m) => m.id !== initial.from)?.id ?? '');
  const [amountStr, setAmountStr] = useState(initial.amount ? toInput(initial.amount) : '');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const options = state.members.map((m) => ({ value: m.id, label: m.name }));

  const submit = () => {
    const amount = parseTL(amountStr);
    if (from === to) return setError('Ödeyen ve alan farklı kişiler olmalı.');
    if (!amount || amount <= 0) return setError('Geçerli bir tutar gir.');
    update((s) => ({ ...s, payments: [...s.payments, { id: uid(), from, to, amount, date, note: note.trim() || undefined }] }));
    onDone();
  };

  return (
    <>
      <AmountField value={amountStr} onChangeText={setAmountStr} />
      <View style={{ gap: 8 }}>
        <Label>Ödeyen</Label>
        <Chips value={from} onChange={setFrom} options={options} />
      </View>
      <View style={{ gap: 8 }}>
        <Label>Alan</Label>
        <Chips value={to} onChange={setTo} options={options} />
      </View>
      <DateField value={date} onChange={setDate} />
      <Field label="Not (isteğe bağlı)" value={note} onChangeText={setNote} placeholder="ör. IBAN'a gönderildi" />
      <ErrorText>{error}</ErrorText>
      <Btn title="Kaydet" onPress={submit} />
    </>
  );
}
