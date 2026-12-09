import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth';
import { api } from '../api';
import type { Member } from '../shared';
import { Avatar, B, Btn, C, Card, ErrorText, Field, Label, Muted, Row, Segmented } from '../ui';

export default function HouseSetup() {
  const { session, refresh, logout } = useAuth();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [house, setHouse] = useState('');
  const [names, setNames] = useState<string[]>(['']);
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState<{ houseName: string; unclaimedMembers: Member[] } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>) => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const create = () =>
    run(async () => {
      await api('/houses', { method: 'POST', body: { name: house, roommates: names.map((n) => n.trim()).filter(Boolean) } });
      await refresh();
    });

  const lookup = () => run(async () => setPreview(await api(`/invites/${encodeURIComponent(code.trim())}`)));

  const join = (memberId?: string) =>
    run(async () => {
      await api(`/invites/${encodeURIComponent(code.trim())}/join`, { method: 'POST', body: { memberId } });
      await refresh();
    });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.primarySoft }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 16, padding: 22 }}>
          <Text style={{ fontSize: 28, fontWeight: '900', color: C.primary }}>🏠 RoomMate</Text>
          <Muted>Merhaba {session?.user.name}! Yeni bir ev kur ya da ev arkadaşından aldığın davet koduyla katıl.</Muted>
          <Segmented
            value={mode}
            onChange={(m) => {
              setMode(m);
              setError('');
            }}
            options={[
              { value: 'create', label: 'Ev kur' },
              { value: 'join', label: 'Koda katıl' },
            ]}
          />

          {mode === 'create' ? (
            <>
              <Field label="Evin adı" value={house} onChangeText={setHouse} placeholder="ör. Moda'daki ev" />
              <Label>Ev arkadaşların (isteğe bağlı)</Label>
              <Muted small>Davet koduyla katılınca kendilerini bu listeden seçerler.</Muted>
              {names.map((n, i) => (
                <Row key={i}>
                  <Field
                    style={{ flex: 1 }}
                    value={n}
                    onChangeText={(t) => setNames((arr) => arr.map((x, j) => (j === i ? t : x)))}
                    placeholder={`${i + 2}. kişi`}
                  />
                  {names.length > 1 && (
                    <Pressable onPress={() => setNames((a) => a.filter((_, j) => j !== i))} hitSlop={8}>
                      <Text style={{ fontSize: 18, color: C.muted }}>✕</Text>
                    </Pressable>
                  )}
                </Row>
              ))}
              <Btn title="+ Kişi ekle" variant="ghost" small onPress={() => setNames((a) => [...a, ''])} />
              <ErrorText>{error}</ErrorText>
              <Btn title="Evi oluştur" onPress={create} loading={busy} />
            </>
          ) : !preview ? (
            <>
              <Field
                label="Davet kodu"
                value={code}
                onChangeText={(t) => setCode(t.toUpperCase())}
                autoCapitalize="characters"
                maxLength={12}
                placeholder="ör. K7MPQ2"
                style={{ fontSize: 22, letterSpacing: 4, textAlign: 'center', fontWeight: '800' }}
              />
              <ErrorText>{error}</ErrorText>
              <Btn title="Evi bul" onPress={lookup} loading={busy} disabled={!code.trim()} />
            </>
          ) : (
            <>
              <Text style={{ fontSize: 16, color: C.text }}>
                <Text style={{ fontWeight: '800' }}>{preview.houseName}</Text> evine katılıyorsun.
              </Text>
              {preview.unclaimedMembers.length > 0 && (
                <View style={{ gap: 8 }}>
                  <Muted small>Listede sen varsan kendini seç:</Muted>
                  {preview.unclaimedMembers.map((m) => (
                    <Pressable key={m.id} onPress={() => join(m.id)} disabled={busy}>
                      <Row style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12 }}>
                        <Avatar member={m} />
                        <View style={{ flex: 1 }}>
                          <B>{m.name}</B>
                        </View>
                        <Text style={{ color: C.primary, fontWeight: '700' }}>Bu benim →</Text>
                      </Row>
                    </Pressable>
                  ))}
                </View>
              )}
              <ErrorText>{error}</ErrorText>
              <Btn
                title={preview.unclaimedMembers.length ? `Listede yokum, ${session?.user.name} olarak katıl` : 'Katıl'}
                onPress={() => join()}
                loading={busy}
              />
              <Btn title="Geri" variant="ghost" onPress={() => setPreview(null)} />
            </>
          )}
          <Btn title={`Çıkış yap (${session?.user.email})`} variant="ghost" small onPress={logout} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
