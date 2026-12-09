import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth';
import { Brand } from '../components/Brand';
import { Btn, C, ErrorText, Field, Icon, Muted, Row, Segmented, T } from '../ui';

export default function Login() {
  const { login, register, serverUrl, changeServer } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showServer, setShowServer] = useState(false);
  const [server, setServer] = useState(serverUrl);

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(email.trim(), password);
      else await register(name.trim(), email.trim(), password);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, gap: 26 }} keyboardShouldPersistTaps="handled">
          <View style={{ marginTop: 16 }}>
            <Brand />
          </View>
          <View style={{ gap: 10 }}>
            <T size={34} w="x" style={{ letterSpacing: -1, lineHeight: 37 }}>
              Kira, fatura ve market. Kim ne kadar ödeyecek, hep belli.
            </T>
            <Muted>Ev arkadaşlarınla ortak masrafları, ödemeleri ve ev işlerini tek yerde takip et.</Muted>
          </View>

          <View style={{ gap: 16 }}>
            <Segmented
              value={mode}
              onChange={(m) => {
                setMode(m);
                setError('');
              }}
              options={[
                { value: 'login', label: 'Giriş yap' },
                { value: 'register', label: 'Hesap oluştur' },
              ]}
            />
            {mode === 'register' && <Field label="Adın" value={name} onChangeText={setName} placeholder="ör. Ayşe" autoComplete="name" />}
            <Field label="E-posta" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            <Field
              label="Şifre"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder={mode === 'register' ? 'En az 6 karakter' : ''}
              onSubmitEditing={submit}
            />
            <ErrorText>{error}</ErrorText>
            <Btn title={mode === 'login' ? 'Giriş yap' : 'Hesap oluştur'} onPress={submit} loading={busy} />
          </View>

          <View style={{ flex: 1 }} />
          <View style={{ gap: 8 }}>
            <Pressable onPress={() => setShowServer((v) => !v)} hitSlop={8}>
              <Row gap={6}>
                <Icon name="server-outline" size={14} color={C.muted} />
                <T size={13} color={C.muted}>
                  Sunucu: {serverUrl}
                </T>
              </Row>
            </Pressable>
            {showServer && (
              <Row>
                <Field value={server} onChangeText={setServer} autoCapitalize="none" keyboardType="url" placeholder="http://192.168.1.10:3001" style={{ flex: 1 }} />
                <Btn
                  title="Kaydet"
                  variant="default"
                  small
                  onPress={async () => {
                    await changeServer(server.trim());
                    setShowServer(false);
                  }}
                />
              </Row>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
