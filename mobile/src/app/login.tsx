import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth';
import { Btn, C, Card, ErrorText, Field, Muted, Segmented } from '../ui';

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
    <SafeAreaView style={{ flex: 1, backgroundColor: C.primarySoft }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }} keyboardShouldPersistTaps="handled">
          <Card style={{ gap: 16, padding: 22 }}>
            <Text style={{ fontSize: 30, fontWeight: '900', color: C.primary }}>🏠 RoomMate</Text>
            <Muted>Kira, aidat, faturalar, ortak harcamalar ve ev işleri. Hepsi tek yerde, herkes için adil.</Muted>
            <Segmented
              value={mode}
              onChange={setMode}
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

            <Pressable onPress={() => setShowServer((v) => !v)}>
              <Muted small>⚙️ Sunucu: {serverUrl}</Muted>
            </Pressable>
            {showServer && (
              <View style={{ gap: 8 }}>
                <Field value={server} onChangeText={setServer} autoCapitalize="none" keyboardType="url" placeholder="http://192.168.1.10:3001" />
                <Btn
                  title="Sunucuyu kaydet"
                  variant="default"
                  small
                  onPress={async () => {
                    await changeServer(server.trim());
                    setShowServer(false);
                  }}
                />
              </View>
            )}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
