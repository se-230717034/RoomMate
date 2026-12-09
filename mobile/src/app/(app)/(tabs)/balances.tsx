import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useStore } from '../../../store';
import { computeBalances, formatDate, formatTL, parseTL, simplifyDebts, toInput, todayISO, uid, type Transfer } from '../../../shared';
import { DateField } from '../../../components/ExpenseForm';
import { Avatar, B, Btn, C, Card, Chips, confirmAsync, Empty, ErrorText, Field, H2, Label, ListItem, Muted, Row, Screen, Sheet } from '../../../ui';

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
        <Card style={{ gap: 12 }}>
          <H2>Net bakiyeler</H2>
          {state.members.map((m) => {
            const v = balances[m.id] ?? 0;
            const w = `${(Math.abs(v) / maxAbs) * 50}%` as const;
            return (
              <View key={m.id} style={{ gap: 6 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Row gap={8}>
                    <Avatar member={m} size={24} />
                    <B>{m.name}</B>
                  </Row>
                  <B color={v > 0 ? C.pos : v < 0 ? C.neg : C.muted}>
                    {v > 0 ? '+' : v < 0 ? '−' : ''}
                    {formatTL(Math.abs(v))}
                  </B>
                </Row>
                <View style={{ height: 10, backgroundColor: '#f1f2f8', borderRadius: 99, overflow: 'hidden' }}>
                  <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, backgroundColor: '#cfd2e0' }} />
                  <View
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      width: w,
                      borderRadius: 99,
                      backgroundColor: v >= 0 ? '#34d399' : '#f87171',
                      ...(v >= 0 ? { left: '50%' } : { right: '50%' }),
                    }}
                  />
                </View>
              </View>
            );
          })}
          <Muted small>+ alacaklı, − borçlu</Muted>
        </Card>

        <Card>
          <H2>Önerilen ödemeler</H2>
          <Muted small>Borçlar en az sayıda ödemeyle kapanacak şekilde sadeleştirildi.</Muted>
          {transfers.length === 0 ? (
            <Empty icon="🎉" text="Herkes ödeşik! Kimsenin kimseye borcu yok." />
          ) : (
            transfers.map((t, i) => (
              <ListItem
                key={i}
                last={i === transfers.length - 1}
                left={<Avatar member={memberById(t.from)} />}
                title={
                  <Text style={{ color: C.text, fontSize: 15 }}>
                    <Text style={{ fontWeight: '800' }}>{memberById(t.from)?.name}</Text> → <Text style={{ fontWeight: '800' }}>{memberById(t.to)?.name}</Text>
                  </Text>
                }
                subtitle={<B color={t.from === me?.id ? C.neg : t.to === me?.id ? C.pos : C.text}>{formatTL(t.amount)}</B>}
                right={<Btn title="Ödendi" small variant="default" onPress={() => setPaying(t)} />}
              />
            ))
          )}
        </Card>

        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <H2>Ödeme geçmişi</H2>
            <Btn title="+ Ödeme kaydet" small variant="ghost" onPress={() => setPaying({ from: me?.id })} />
          </Row>
          {payments.length === 0 ? (
            <Muted>Henüz ödeşme kaydı yok.</Muted>
          ) : (
            payments.map((p, i) => (
              <ListItem
                key={p.id}
                last={i === payments.length - 1}
                onPress={() => removePayment(p.id)}
                left={<Avatar member={memberById(p.from)} size={26} />}
                title={`${memberById(p.from)?.name ?? '?'} → ${memberById(p.to)?.name ?? '?'}`}
                subtitle={`${formatDate(p.date)}${p.note ? ` · ${p.note}` : ''} · silmek için dokun`}
                right={<B>{formatTL(p.amount)}</B>}
              />
            ))
          )}
        </Card>
      </Screen>

      <Sheet visible={!!paying} title="Ödeşme kaydet" onClose={() => setPaying(null)}>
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
  const options = state.members.map((m) => ({ value: m.id, label: m.name, color: m.color }));

  const submit = () => {
    const amount = parseTL(amountStr);
    if (from === to) return setError('Ödeyen ve alan farklı kişiler olmalı.');
    if (!amount || amount <= 0) return setError('Geçerli bir tutar gir.');
    update((s) => ({ ...s, payments: [...s.payments, { id: uid(), from, to, amount, date, note: note.trim() || undefined }] }));
    onDone();
  };

  return (
    <>
      <Label>Ödeyen</Label>
      <Chips value={from} onChange={setFrom} options={options} />
      <Label>Alan</Label>
      <Chips value={to} onChange={setTo} options={options} />
      <Field label="Tutar (₺)" value={amountStr} onChangeText={setAmountStr} keyboardType="decimal-pad" style={{ fontSize: 22, fontWeight: '800' }} />
      <DateField value={date} onChange={setDate} />
      <Field label="Not" value={note} onChangeText={setNote} placeholder="ör. IBAN'a gönderildi" />
      <ErrorText>{error}</ErrorText>
      <Btn title="Kaydet" onPress={submit} />
    </>
  );
}
