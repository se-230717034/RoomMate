import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Member } from './shared';

export const C = {
  bg: '#f4f5fb',
  card: '#ffffff',
  text: '#1e1b3a',
  muted: '#6b6f86',
  line: '#e6e7f0',
  primary: '#4f46e5',
  primarySoft: '#eef2ff',
  pos: '#059669',
  neg: '#dc2626',
  warn: '#b45309',
};

/* ---------- Onay / bilgi (telefonda yerel diyalog, web önizlemede tarayıcı diyaloğu) ---------- */

export function confirmAsync(message: string, okText = 'Evet', destructive = false): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message));
  return new Promise((resolve) =>
    Alert.alert('Emin misin?', message, [
      { text: 'Vazgeç', style: 'cancel', onPress: () => resolve(false) },
      { text: okText, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ]),
  );
}

export function notify(message: string) {
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert('RoomMate', message);
}

/* ---------- Yerleşim ---------- */

export function Screen({ children, refreshing, onRefresh }: { children: ReactNode; refreshing?: boolean; onRefresh?: () => void }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.primary} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Row({ children, style, gap = 10 }: { children: ReactNode; style?: ViewStyle; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export const H1 = ({ children }: { children: ReactNode }) => <Text style={s.h1}>{children}</Text>;
export const H2 = ({ children }: { children: ReactNode }) => <Text style={s.h2}>{children}</Text>;
export const Muted = ({ children, small }: { children: ReactNode; small?: boolean }) => (
  <Text style={{ color: C.muted, fontSize: small ? 12 : 14 }}>{children}</Text>
);
export const B = ({ children, color }: { children: ReactNode; color?: string }) => (
  <Text style={{ fontWeight: '700', color: color ?? C.text, fontSize: 15 }}>{children}</Text>
);

export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
      <H2>{title}</H2>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ color: C.primary, fontWeight: '600' }}>{action}</Text>
        </Pressable>
      )}
    </Row>
  );
}

/* ---------- Butonlar ---------- */

type BtnVariant = 'primary' | 'default' | 'ghost' | 'danger';
export function Btn({
  title,
  onPress,
  variant = 'primary',
  small,
  disabled,
  loading,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: BtnVariant;
  small?: boolean;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const bg = { primary: C.primary, default: '#fff', ghost: 'transparent', danger: '#fff' }[variant];
  const fg = { primary: '#fff', default: C.text, ghost: C.primary, danger: C.neg }[variant];
  const border = { primary: C.primary, default: C.line, ghost: 'transparent', danger: '#fecaca' }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
        small && { paddingVertical: 7, paddingHorizontal: 12 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 13 : 15 }}>{title}</Text>}
    </Pressable>
  );
}

/* ---------- Form ---------- */

export function Field({ label, style, ...props }: TextInputProps & { label?: string }) {
  return (
    <View style={{ gap: 6, flex: (style as ViewStyle)?.flex }}>
      {label && <Text style={s.label}>{label}</Text>}
      <TextInput placeholderTextColor="#9aa0b4" style={[s.input, style]} {...props} />
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

/** Yatay kaydırılabilir seçim çipleri (mobilde açılır listeden daha rahat) */
export function Chips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; color?: string }[];
  value: T | undefined;
  onChange: (v: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            style={[s.chip, on && { backgroundColor: o.color ?? C.primary, borderColor: o.color ?? C.primary }]}
          >
            <Text style={{ color: on ? '#fff' : C.text, fontWeight: '600' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={s.segmented}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segment, o.value === value && s.segmentOn]}>
          <Text style={{ fontWeight: '700', color: o.value === value ? C.primary : C.muted }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <Text style={s.error}>{children}</Text>;
}

/* ---------- Görsel parçalar ---------- */

export function Avatar({ member, size = 30 }: { member?: Member; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: member?.color ?? '#cbd5e1', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.45 }}>{member?.name.slice(0, 1).toLocaleUpperCase('tr-TR') ?? '?'}</Text>
    </View>
  );
}

export function Badge({ text, tone = 'default' }: { text: string; tone?: 'default' | 'ok' | 'bad' | 'warn' }) {
  const colors = {
    default: ['#eef0f6', '#4b4f6a'],
    ok: ['#d1fae5', '#047857'],
    bad: ['#fee2e2', '#b91c1c'],
    warn: ['#fef3c7', '#b45309'],
  }[tone];
  return (
    <View style={{ backgroundColor: colors[0], paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
      <Text style={{ color: colors[1], fontSize: 12, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

export function IconBox({ icon, color }: { icon: string; color: string }) {
  return (
    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 19 }}>{icon}</Text>
    </View>
  );
}

export function ListItem({ left, title, subtitle, right, onPress, last }: { left?: ReactNode; title: ReactNode; subtitle?: ReactNode; right?: ReactNode; onPress?: () => void; last?: boolean }) {
  const body = (
    <View style={[s.listItem, last && { borderBottomWidth: 0 }]}>
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        {typeof title === 'string' ? <B>{title}</B> : title}
        {subtitle ? typeof subtitle === 'string' ? <Muted small>{subtitle}</Muted> : subtitle : null}
      </View>
      {right}
    </View>
  );
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>{body}</Pressable> : body;
}

export function Empty({ icon, text, children }: { icon: string; text: string; children?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 28, gap: 10 }}>
      <Text style={{ fontSize: 40 }}>{icon}</Text>
      <Text style={{ color: C.muted, textAlign: 'center' }}>{text}</Text>
      {children}
    </View>
  );
}

export function Stat({ label, value, sub, color, onPress }: { label: string; value: string; sub?: string; color?: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.card, { flex: 1, minWidth: '45%', gap: 4, padding: 14 }]}>
      <Muted small>{label}</Muted>
      <Text style={{ fontSize: 21, fontWeight: '800', color: color ?? C.text }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {sub ? <Muted small>{sub}</Muted> : null}
    </Pressable>
  );
}

/* ---------- Alttan açılan form sayfası ---------- */

export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} transparent={Platform.OS === 'web'}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Row style={{ justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line, backgroundColor: '#fff' }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, flex: 1 }}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={{ fontSize: 16, color: C.primary, fontWeight: '700' }}>Kapat</Text>
            </Pressable>
          </Row>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export const s = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.line,
    shadowColor: '#141438',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  h1: { fontSize: 26, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  h2: { fontSize: 17, fontWeight: '800', color: C.text },
  label: { fontSize: 13, fontWeight: '700', color: '#3b3f5c' },
  input: { borderWidth: 1, borderColor: '#d9dbe7', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, backgroundColor: '#fff', color: C.text },
  btn: { borderWidth: 1, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 99, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff' },
  segmented: { flexDirection: 'row', backgroundColor: '#eceef6', borderRadius: 12, padding: 3 },
  segment: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 10 },
  segmentOn: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  error: { color: C.neg, backgroundColor: '#fef2f2', padding: 10, borderRadius: 10, overflow: 'hidden' },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line },
});
