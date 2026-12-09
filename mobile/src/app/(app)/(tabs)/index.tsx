import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../../../store';
import {
  addDays,
  billStatus,
  CATEGORIES,
  computeBalances,
  currentMonthKey,
  daysBetween,
  formatDate,
  formatTL,
  FREQ_DAYS,
  monthKey,
  monthLabel,
  relativeDays,
  simplifyDebts,
  todayISO,
} from '../../../shared';
import { Avatar, Badge, B, C, Card, IconBox, ListItem, Muted, Row, Screen, SectionHead, Stat } from '../../../ui';

export default function Dashboard() {
  const { state, me, memberById, reload, saving, online } = useStore();
  const [refreshing, setRefreshing] = useState(false);
  const month = currentMonthKey();
  const today = todayISO();

  const balances = useMemo(() => computeBalances(state.members, state.expenses, state.payments), [state]);
  const transfers = useMemo(() => simplifyDebts(balances), [balances]);
  const myBalance = me ? balances[me.id] ?? 0 : 0;
  const myTransfers = transfers.filter((t) => t.from === me?.id || t.to === me?.id);

  const monthExpenses = state.expenses.filter((e) => monthKey(e.date) === month);
  const monthTotal = monthExpenses.reduce((t, e) => t + e.amount, 0);
  const myShare = monthExpenses.reduce((t, e) => t + (e.split.find((x) => x.memberId === me?.id)?.share ?? 0), 0);

  const bills = state.bills
    .filter((b) => b.active)
    .map((b) => ({ bill: b, status: billStatus(b, month, state.expenses) }))
    .sort((a, b) => a.bill.dueDay - b.bill.dueDay);
  const unpaid = bills.filter((b) => b.status.kind !== 'paid');

  const myChores = state.chores
    .map((c) => {
      const assignee = c.rotation[c.currentIndex % Math.max(c.rotation.length, 1)];
      const due = c.lastDone ? addDays(c.lastDone, FREQ_DAYS[c.frequency]) : today;
      return { chore: c, assignee, diff: daysBetween(today, due) };
    })
    .filter((c) => c.assignee === me?.id)
    .sort((a, b) => a.diff - b.diff);

  const pinned = state.notes.filter((n) => n.pinned);
  const recent = [...state.expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <Screen refreshing={refreshing} onRefresh={onRefresh}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Muted small>{state.houseName} · {monthLabel(month)}</Muted>
            <Text style={{ fontSize: 26, fontWeight: '800', color: C.text }}>Merhaba {me?.name} 👋</Text>
          </View>
          <Row gap={6}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: !online ? '#ef4444' : saving ? '#f59e0b' : '#10b981' }} />
            <Avatar member={me} size={36} />
          </Row>
        </Row>

        <Row gap={10} style={{ flexWrap: 'wrap' }}>
          <Stat
            label="Bakiyen"
            value={myBalance === 0 ? 'Ödeşik' : formatTL(Math.abs(myBalance))}
            sub={myBalance > 0 ? 'alacaklısın' : myBalance < 0 ? 'borçlusun' : 'borcun yok'}
            color={myBalance > 0 ? C.pos : myBalance < 0 ? C.neg : undefined}
            onPress={() => router.navigate('/balances')}
          />
          <Stat label="Bu ay ev harcaması" value={formatTL(monthTotal)} sub={`payın ${formatTL(myShare)}`} onPress={() => router.navigate('/expenses')} />
          <Stat
            label="Bekleyen ödemeler"
            value={String(unpaid.length)}
            sub={`${bills.length - unpaid.length}/${bills.length} ödendi`}
            color={unpaid.some((u) => u.status.kind === 'overdue') ? C.neg : undefined}
            onPress={() => router.navigate('/bills')}
          />
          <Stat label="Alışveriş" value={String(state.shopping.filter((x) => !x.done).length)} sub="alınacak ürün" onPress={() => router.push('/shopping')} />
        </Row>

        <Card>
          <SectionHead title="📅 Kira, aidat ve faturalar" action="Tümü" onAction={() => router.navigate('/bills')} />
          {bills.length === 0 && <Muted>Henüz tekrarlayan ödeme yok.</Muted>}
          {bills.map(({ bill, status }, i) => (
            <ListItem
              key={bill.id}
              last={i === bills.length - 1}
              left={<IconBox icon={CATEGORIES[bill.category].icon} color={CATEGORIES[bill.category].color} />}
              title={bill.title}
              subtitle={`Ayın ${bill.dueDay}. günü · ${memberById(bill.payerId)?.name ?? ''} öder`}
              right={
                status.kind === 'paid' ? (
                  <Badge text="Ödendi" tone="ok" />
                ) : (
                  <Badge text={relativeDays(status.days)} tone={status.kind === 'overdue' ? 'bad' : status.days <= 3 ? 'warn' : 'default'} />
                )
              }
            />
          ))}
        </Card>

        <Card>
          <SectionHead title="💸 Borç durumun" action="Detay" onAction={() => router.navigate('/balances')} />
          {myTransfers.length === 0 ? (
            <Muted>Herkesle ödeşiksin. 🎉</Muted>
          ) : (
            myTransfers.map((t, i) => {
              const iOwe = t.from === me?.id;
              const other = memberById(iOwe ? t.to : t.from);
              return (
                <ListItem
                  key={i}
                  last={i === myTransfers.length - 1}
                  left={<Avatar member={other} />}
                  title={other?.name ?? ''}
                  subtitle={iOwe ? 'sen ödeyeceksin' : 'sana ödeyecek'}
                  right={<B color={iOwe ? C.neg : C.pos}>{formatTL(t.amount)}</B>}
                />
              );
            })
          )}
        </Card>

        <Card>
          <SectionHead title="🧹 Sıradaki görevlerin" action="Görevler" onAction={() => router.push('/chores')} />
          {myChores.length === 0 ? (
            <Muted>Şu an sırada olduğun bir görev yok.</Muted>
          ) : (
            myChores.map(({ chore, diff }, i) => (
              <ListItem
                key={chore.id}
                last={i === myChores.length - 1}
                title={chore.title}
                right={<Badge text={relativeDays(diff)} tone={diff < 0 ? 'bad' : diff === 0 ? 'warn' : 'default'} />}
              />
            ))
          )}
        </Card>

        <Card>
          <SectionHead title="🧾 Son harcamalar" action="Tümü" onAction={() => router.navigate('/expenses')} />
          {recent.length === 0 && <Muted>Henüz harcama yok.</Muted>}
          {recent.map((e, i) => (
            <ListItem
              key={e.id}
              last={i === recent.length - 1}
              left={<IconBox icon={CATEGORIES[e.category].icon} color={CATEGORIES[e.category].color} />}
              title={e.title}
              subtitle={`${formatDate(e.date)} · ${memberById(e.paidBy)?.name ?? ''} ödedi`}
              right={<B>{formatTL(e.amount)}</B>}
            />
          ))}
        </Card>

        {pinned.length > 0 && (
          <Card>
            <SectionHead title="📌 Sabitlenmiş duyurular" action="Pano" onAction={() => router.push('/board')} />
            {pinned.map((n) => (
              <View key={n.id} style={{ backgroundColor: C.primarySoft, borderRadius: 12, padding: 12, marginTop: 6, gap: 6 }}>
                <Text style={{ color: C.text }}>{n.text}</Text>
                <Muted small>— {memberById(n.authorId)?.name}</Muted>
              </View>
            ))}
          </Card>
        )}
      </Screen>
    </SafeAreaView>
  );
}
