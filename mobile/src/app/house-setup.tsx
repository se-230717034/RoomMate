import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth';
import { api } from '../api';
import type { Member } from '../shared';
import { Brand } from '../components/Brand';
import { Avatar, Btn, C, ErrorText, Field, Icon, Label, Muted, Row, s, Segmented, T } from '../ui';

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
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ marginTop: 16 }}>
          <Brand size={24} />
        </View>
        <View style={{ gap: 8 }}>
          <T size={30} w="x" style={{ letterSpacing: -0.8, lineHeight: 34 }}>
            Merhaba {session?.user.name}. Evini kur ya da bir eve katıl.
          </T>
          <Muted>Ev arkadaşından aldığın 6 haneli kodla mevcut bir eve girebilirsin.</Muted>
        </View>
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
          <View style={{ gap: 16 }}>
            <Field label="Evin adı" value={house} onChangeText={setHouse} placeholder="ör. Moda'daki ev" />
            <View style={{ gap: 8 }}>
              <Label>Ev arkadaşların (isteğe bağlı)</Label>
              {names.map((n, i) => (
                <Row key={i}>
                  <TextInput
                    style={[s.input, { flex: 1, minWidth: 0 }]}
                    value={n}
                    onChangeText={(t) => setNames((arr) => arr.map((x, j) => (j === i ? t : x)))}
                    placeholder={`${i + 2}. kişinin adı`}
                    placeholderTextColor={C.faint}
                  />
                  {names.length > 1 && (
                    <Pressable onPress={() => setNames((a) => a.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel="Kaldır">
                      <Icon name="close" color={C.muted} />
                    </Pressable>
                  )}
                </Row>
              ))}
              <Btn title="Kişi ekle" icon="add" variant="ghost" small onPress={() => setNames((a) => [...a, ''])} style={{ alignSelf: 'flex-start' }} />
            </View>
            <ErrorText>{error}</ErrorText>
            <Btn title="Evi oluştur" onPress={create} loading={busy} />
          </View>
        ) : !preview ? (
          <View style={{ gap: 16 }}>
            <Field
              label="Davet kodu"
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              autoCapitalize="characters"
              maxLength={12}
              placeholder="K7MPQ2"
              style={{ fontSize: 26, letterSpacing: 6, textAlign: 'center' }}
            />
            <ErrorText>{error}</ErrorText>
            <Btn title="Evi bul" onPress={lookup} loading={busy} disabled={!code.trim()} />
          </View>
        ) : (
          <View style={{ gap: 16 }}>
            <T size={18}>
              <T size={18} w="b">
                {preview.houseName}
              </T>{' '}
              evine katılıyorsun.
            </T>
            {preview.unclaimedMembers.length > 0 && (
              <View style={{ gap: 8 }}>
                <Label>Listede sen varsan kendini seç</Label>
                {preview.unclaimedMembers.map((m) => (
                  <Pressable key={m.id} onPress={() => join(m.id)} disabled={busy}>
                    <Row style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12 }}>
                      <Avatar member={m} />
                      <T w="s" style={{ flex: 1 }}>
                        {m.name}
                      </T>
                      <T w="s" color={C.greenDeep}>
                        Bu benim
                      </T>
                    </Row>
                  </Pressable>
                ))}
              </View>
            )}
            <ErrorText>{error}</ErrorText>
            <Btn title={preview.unclaimedMembers.length ? `Listede yokum, ${session?.user.name} olarak katıl` : 'Katıl'} onPress={() => join()} loading={busy} />
            <Btn title="Geri" variant="default" onPress={() => setPreview(null)} />
          </View>
        )}
        <Btn title={`Çıkış yap (${session?.user.email})`} variant="ghost" small onPress={logout} style={{ alignSelf: 'flex-start' }} />
      </ScrollView>
    </SafeAreaView>
  );
}
