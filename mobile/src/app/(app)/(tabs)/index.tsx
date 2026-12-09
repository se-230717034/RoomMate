import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../../../store';
import {
  addDays,
  billStatus,
  computeBalances,
  currentMonthKey,
  daysBetween,
  formatTL,
  FREQ_DAYS,
  relativeDays,
  simplifyDebts,
  todayISO,
  uid,
  type Transfer,
} from '../../../shared';
import { ExpenseForm, type ExpenseDraft } from '../../../components/ExpenseForm';
import { Avatar, Badge, Btn, C, CategoryIcon, confirmAsync, ListItem, Muted, Row, Screen, Section, Sheet, T } from '../../../ui';

export default function Summary() {
  const { state, update, me, memberById, reload, saving, online } = useStore();
  const [refreshing, setRefreshing] = useState(false);
  const [adding, setAdding] = useState(false);
  const month = currentMonthKey();
  const today = todayISO();

  const balances = useMemo(() => computeBalances(state.members, state.expenses, state.payments), [state]);
  const myBalance = me ? balances[me.id] ?? 0 : 0;
  const myTransfers = useMemo(() => simplifyDebts(balances).filter((t) => t.from === me?.id || t.to === me?.id), [balances, me]);

  const unpaid = state.bills
    .filter((b) => b.active)
    .map((b) => ({ bill: b, status: billStatus(b, month, state.expenses) }))
    .flatMap((x) => (x.status.kind === 'paid' ? [] : [{ bill: x.bill, status: x.status }]))
    .sort((a, b) => a.bill.dueDay - b.bill.dueDay);

  const myChores = state.chores
    .map((c) => {
      const assignee = c.rotation[c.currentIndex % Math.max(c.rotation.length, 1)];
      const due = c.lastDone ? addDays(c.lastDone, FREQ_DAYS[c.frequency]) : today;
      return { chore: c, assignee, diff: daysBetween(today, due) };
    })
    .filter((c) => c.assignee === me?.id)
    .sort((a, b) => a.diff - b.diff);

  const tone = myBalance > 0 ? 'green' : myBalance < 0 ? 'pink' : 'even';
  const block = { green: [C.green, '#fff'], pink: [C.pink, C.pinkInk], even: [C.surface, C.ink] }[tone];
  const headline =
    myBalance > 0 ? 'Ev arkadaşların sana ödeyecek' : myBalance < 0 ? 'Ev arkadaşlarına ödeyeceğin' : 'Herkesle ödeşiksin';

  const settle = async (t: Transfer) => {
    const from = memberById(t.from)?.name;
    const to = memberById(t.to)?.name;
    if (!(await confirmAsync(`${formatTL(t.amount)} ödeme kaydedilsin mi? (${from} → ${to})`, 'Kaydet'))) return;
    update((s) => ({ ...s, payments: [...s.payments, { id: uid(), from: t.from, to: t.to, amount: t.amount, date: today }] }));
  };

  const markDone = (choreId: string) =>
    update((s) => ({
      ...s,
      chores: s.chores.map((c) =>
        c.id === choreId && me
          ? { ...c, lastDone: today, currentIndex: (c.currentIndex + 1) % c.rotation.length, history: [{ memberId: me.id, date: today }, ...c.history].slice(0, 30) }
          : c,
      ),
    }));

  const addExpense = (draft: ExpenseDraft) => {
    update((s) => ({ ...s, expenses: [...s.expenses, { ...draft, id: uid() }] }));
    setAdding(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Muted small>{state.houseName}</Muted>
            <T size={28} w="x" style={{ letterSpacing: -0.6, lineHeight: 32 }}>
              Özet
            </T>
          </View>
          <Row gap={8}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: !online ? C.pinkInk : saving ? C.warn : C.green }} />
            <Avatar member={me} size={38} />
          </Row>
        </Row>

        {/* Bakiye bloğu: uygulamanın en önemli bilgisi */}
        <View style={{ backgroundColor: block[0], borderRadius: 18, padding: 20, gap: 14 }}>
          <View>
            <T size={14} w="m" color={block[1]}>
              {headline}
            </T>
            <T size={44} w="x" color={block[1]} tabular style={{ letterSpacing: -1.2, lineHeight: 50 }}>
              {formatTL(Math.abs(myBalance))}
            </T>
          </View>
          {myTransfers.map((t, i) => {
            const iOwe = t.from === me?.id;
            const other = memberById(iOwe ? t.to : t.from);
            return (
              <Row key={i} style={{ borderTopWidth: 1, borderColor: tone === 'green' ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.08)', paddingTop: 12 }}>
                <View style={{ flex: 1 }}>
                  <T w="s" color={block[1]}>
                    {other?.name}
                  </T>
                  <T size={13} color={block[1]}>
                    {iOwe ? 'sen ödeyeceksin' : 'sana ödeyecek'}
                  </T>
                </View>
                <T w="b" color={block[1]} tabular>
                  {formatTL(t.amount)}
                </T>
                <Pressable onPress={() => settle(t)} hitSlop={8} style={{ backgroundColor: tone === 'green' ? 'rgba(255,255,255,0.22)' : C.bg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}>
                  <T size={13} w="s" color={block[1]}>
                    Ödendi
                  </T>
                </Pressable>
              </Row>
            );
          })}
          <Pressable onPress={() => router.push('/balances')} hitSlop={6}>
            <T size={14} w="s" color={block[1]} style={{ textDecorationLine: 'underline' }}>
              Tüm bakiyeler ve ödeme geçmişi
            </T>
          </Pressable>
        </View>

        <Btn title="Harcama ekle" icon="add" onPress={() => setAdding(true)} />

        <Section title="Bu ay ödenecekler" action={unpaid.length ? 'Faturalar' : undefined} onAction={() => router.navigate('/bills')}>
          {unpaid.length === 0 ? (
            <Muted>Bu ayın kira ve faturaları ödendi.</Muted>
          ) : (
            unpaid.map(({ bill, status }, i) => (
              <ListItem
                key={bill.id}
                last={i === unpaid.length - 1}
                onPress={() => router.navigate('/bills')}
                left={<CategoryIcon category={bill.category} tone={status.kind === 'overdue' ? 'pink' : 'plain'} />}
                title={bill.title}
                subtitle={`${memberById(bill.payerId)?.name} öder`}
                right={
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <T w="s" tabular>
                      {formatTL(bill.amount)}
                    </T>
                    <Badge text={relativeDays(status.days)} tone={status.kind === 'overdue' ? 'bad' : status.days <= 3 ? 'warn' : 'default'} />
                  </View>
                }
              />
            ))
          )}
        </Section>

        <Section title="Sıradaki görevlerin" action="Tüm görevler" onAction={() => router.push('/chores')}>
          {myChores.length === 0 ? (
            <Muted>Şu an sırada olduğun bir görev yok.</Muted>
          ) : (
            myChores.map(({ chore, diff }, i) => (
              <ListItem
                key={chore.id}
                last={i === myChores.length - 1}
                title={chore.title}
                subtitle={relativeDays(diff)}
                right={<Btn title="Yaptım" small variant="default" icon="checkmark" onPress={() => markDone(chore.id)} />}
              />
            ))
          )}
        </Section>
      </Screen>

      <Sheet visible={adding} title="Yeni harcama" onClose={() => setAdding(false)}>
        {adding && <ExpenseForm onSubmit={addExpense} submitLabel="Harcamayı ekle" />}
      </Sheet>
    </SafeAreaView>
  );
}
