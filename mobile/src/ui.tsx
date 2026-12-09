/**
 * RoomMate mobil arayüz parçaları.
 * Tasarım: beyaz zemin, mürekkep siyahı metin, tek vurgu rengi zümrüt (alacak / ödendi),
 * borç için açık pembe. Yazı tipi Schibsted Grotesk. Gölge yok; ayrımı ince çizgiler ve düz renk blokları yapar.
 */
import type { ComponentProps, ReactNode } from 'react';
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
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Category, Member } from './shared';

export const C = {
  bg: '#FFFFFF',
  surface: '#F3F6F4',
  line: '#E2E7E4',
  ink: '#0B0F0D',
  text: '#0B0F0D',
  muted: '#5C6560',
  faint: '#9AA39E',
  green: '#00A86B',
  greenDeep: '#00744A',
  greenSoft: '#DDF3E8',
  pink: '#FFD6E0',
  pinkInk: '#A3173F',
  primary: '#0B0F0D',
  primarySoft: '#F3F6F4',
  pos: '#00744A',
  neg: '#A3173F',
  warn: '#8A5300',
  warnSoft: '#FCEBC7',
};

/** Yazı tipi aileleri (Android'de kalınlık ancak aile adıyla değişir) */
export const F = {
  r: 'SchibstedGrotesk_400Regular',
  m: 'SchibstedGrotesk_500Medium',
  s: 'SchibstedGrotesk_600SemiBold',
  b: 'SchibstedGrotesk_700Bold',
  x: 'SchibstedGrotesk_800ExtraBold',
};

const num: TextStyle = { fontVariant: [] };

/* ---------- Onay / bilgi ---------- */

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

/* ---------- Metin ---------- */

export function T({
  children,
  size = 15,
  w = 'r',
  color = C.ink,
  style,
  numberOfLines,
  tabular,
}: {
  children: ReactNode;
  size?: number;
  w?: keyof typeof F;
  color?: string;
  style?: TextStyle;
  numberOfLines?: number;
  tabular?: boolean;
}) {
  return (
    <Text numberOfLines={numberOfLines} style={[{ fontFamily: F[w], fontSize: size, color, lineHeight: Math.round(size * 1.3) }, tabular && num, style]}>
      {children}
    </Text>
  );
}

export const H1 = ({ children }: { children: ReactNode }) => (
  <T size={30} w="x" style={{ letterSpacing: -0.6, lineHeight: 33 }}>
    {children}
  </T>
);
export const H2 = ({ children }: { children: ReactNode }) => (
  <T size={18} w="b" style={{ letterSpacing: -0.2 }}>
    {children}
  </T>
);
export const Muted = ({ children, small }: { children: ReactNode; small?: boolean }) => (
  <T size={small ? 13 : 15} color={C.muted}>
    {children}
  </T>
);
export const B = ({ children, color }: { children: ReactNode; color?: string }) => (
  <T w="s" color={color ?? C.ink} tabular>
    {children}
  </T>
);

/* ---------- Yerleşim ---------- */

export function Screen({ children, refreshing, onRefresh, pad = 20 }: { children: ReactNode; refreshing?: boolean; onRefresh?: () => void; pad?: number }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ padding: pad, gap: 28, paddingBottom: 110 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.ink} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

/** Bölüm: başlık + isteğe bağlı sağ bağlantı + içerik. Kart yerine boşluk ve çizgiyle ayrılır. */
export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <H2>{title}</H2>
        {action && (
          <Pressable onPress={onAction} hitSlop={10}>
            <T w="s" size={14} color={C.greenDeep}>
              {action}
            </T>
          </Pressable>
        )}
      </Row>
      {children}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ backgroundColor: C.surface, borderRadius: 14, padding: 16 }, style]}>{children}</View>;
}

export function Row({ children, style, gap = 10 }: { children: ReactNode; style?: ViewStyle; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
      <H2>{title}</H2>
      {action && (
        <Pressable onPress={onAction} hitSlop={10}>
          <T w="s" size={14} color={C.greenDeep}>
            {action}
          </T>
        </Pressable>
      )}
    </Row>
  );
}

/* ---------- İkonlar ---------- */

export type IconName = ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 20, color = C.ink }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export const CATEGORY_ICON: Record<Category, IconName> = {
  kira: 'home-outline',
  aidat: 'business-outline',
  elektrik: 'flash-outline',
  su: 'water-outline',
  dogalgaz: 'flame-outline',
  internet: 'wifi-outline',
  market: 'cart-outline',
  temizlik: 'sparkles-outline',
  yemek: 'restaurant-outline',
  diger: 'ellipsis-horizontal',
};

export function CategoryIcon({ category, tone = 'plain' }: { category: Category; tone?: 'plain' | 'green' | 'pink' }) {
  const bg = tone === 'green' ? C.greenSoft : tone === 'pink' ? C.pink : C.surface;
  const fg = tone === 'green' ? C.greenDeep : tone === 'pink' ? C.pinkInk : C.ink;
  return (
    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={CATEGORY_ICON[category]} size={20} color={fg} />
    </View>
  );
}

/** Eski ekranlarla uyum için: emoji yerine kategori ikonu çizer */
export function IconBox({ icon }: { icon: IconName; color?: string }) {
  return (
    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} />
    </View>
  );
}

/* ---------- Butonlar ---------- */

type BtnVariant = 'primary' | 'default' | 'ghost' | 'danger' | 'green';
export function Btn({
  title,
  onPress,
  variant = 'primary',
  small,
  disabled,
  loading,
  icon,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: BtnVariant;
  small?: boolean;
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
  style?: ViewStyle;
}) {
  const bg = { primary: C.ink, green: C.green, default: C.bg, ghost: 'transparent', danger: C.bg }[variant];
  const fg = { primary: '#fff', green: '#fff', default: C.ink, ghost: C.greenDeep, danger: C.pinkInk }[variant];
  const border = { primary: C.ink, green: C.green, default: C.line, ghost: 'transparent', danger: C.line }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        small && { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10 },
        variant === 'ghost' && { paddingHorizontal: 4 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Row gap={6}>
          {icon && <Icon name={icon} size={small ? 16 : 18} color={fg} />}
          <T w="s" size={small ? 14 : 16} color={fg}>
            {title}
          </T>
        </Row>
      )}
    </Pressable>
  );
}

/** Sağ altta yuvarlak ekle butonu */
export function Fab({ onPress, label = 'Ekle' }: { onPress: () => void; label?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      style={({ pressed }) => ({
        position: 'absolute',
        right: 20,
        bottom: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 20,
        height: 52,
        borderRadius: 26,
        backgroundColor: C.ink,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Icon name="add" size={22} color="#fff" />
      <T w="s" size={16} color="#fff">
        {label}
      </T>
    </Pressable>
  );
}

/* ---------- Form ---------- */

export function Label({ children }: { children: ReactNode }) {
  return (
    <T size={13} w="s" color={C.muted}>
      {children}
    </T>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label?: string }) {
  return (
    <View style={{ gap: 6, flex: (style as ViewStyle)?.flex }}>
      {label && <Label>{label}</Label>}
      <TextInput placeholderTextColor={C.faint} style={[s.input, style]} {...props} />
    </View>
  );
}

/** Büyük tutar girişi: formun en önemli alanı */
export function AmountField({ value, onChangeText, label = 'Tutar' }: { value: string; onChangeText: (t: string) => void; label?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <Row gap={8} style={{ borderBottomWidth: 2, borderColor: C.ink, paddingBottom: 4 }}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={C.faint}
          style={{ flex: 1, minWidth: 0, fontFamily: F.x, fontSize: 40, color: C.ink, paddingVertical: 4 }}
        />
        <T size={22} w="b" color={C.muted}>
          TL
        </T>
      </Row>
    </View>
  );
}

export function Chips<V extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: V; label: string; icon?: IconName }[];
  value: V | undefined;
  onChange: (v: V) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} style={[s.chip, on && { backgroundColor: C.ink, borderColor: C.ink }]}>
            <Row gap={6}>
              {o.icon && <Icon name={o.icon} size={16} color={on ? '#fff' : C.ink} />}
              <T w="m" size={14} color={on ? '#fff' : C.ink}>
                {o.label}
              </T>
            </Row>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Segmented<V extends string>({ options, value, onChange }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={s.segmented}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segment, o.value === value && s.segmentOn]}>
          <T w="s" size={14} color={o.value === value ? C.ink : C.muted}>
            {o.label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

/** Kapalıyken tek satır özet, dokununca ayrıntı açılan form bölümü */
export function Disclosure({ label, summary, open, onToggle, children }: { label: string; summary: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <View style={{ borderTopWidth: 1, borderColor: C.line }}>
      <Pressable onPress={onToggle} style={{ paddingVertical: 14 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Label>{label}</Label>
            <T w="m" size={16}>
              {summary}
            </T>
          </View>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={C.muted} />
        </Row>
      </Pressable>
      {open && <View style={{ gap: 10, paddingBottom: 14 }}>{children}</View>}
    </View>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <View style={{ backgroundColor: C.pink, padding: 12, borderRadius: 10 }}>
      <T size={14} w="m" color={C.pinkInk}>
        {children}
      </T>
    </View>
  );
}

/* ---------- Görsel parçalar ---------- */

export function Avatar({ member, size = 32 }: { member?: Member; size?: number }) {
  const color = member?.color ?? '#9AA39E';
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color + '2E', alignItems: 'center', justifyContent: 'center' }}>
      <T w="b" size={size * 0.42} color={C.ink} style={{ lineHeight: size * 0.55 }}>
        {member?.name.slice(0, 1).toLocaleUpperCase('tr-TR') ?? '?'}
      </T>
    </View>
  );
}

export function Badge({ text, tone = 'default' }: { text: string; tone?: 'default' | 'ok' | 'bad' | 'warn' }) {
  const [bg, fg] = {
    default: [C.surface, C.muted],
    ok: [C.greenSoft, C.greenDeep],
    bad: [C.pink, C.pinkInk],
    warn: [C.warnSoft, C.warn],
  }[tone];
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 }}>
      <T size={12} w="s" color={fg}>
        {text}
      </T>
    </View>
  );
}

export function ListItem({
  left,
  title,
  subtitle,
  right,
  onPress,
  last,
}: {
  left?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const body = (
    <View style={[s.listItem, last && { borderBottomWidth: 0 }]}>
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        {typeof title === 'string' ? (
          <T w="m" size={16} numberOfLines={1}>
            {title}
          </T>
        ) : (
          title
        )}
        {subtitle ? typeof subtitle === 'string' ? <Muted small>{subtitle}</Muted> : subtitle : null}
      </View>
      {right}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.55 : 1 })}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

export function Empty({ icon, text, children }: { icon: IconName; text: string; children?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 32, gap: 12 }}>
      <Icon name={icon} size={30} color={C.faint} />
      <T color={C.muted} style={{ textAlign: 'center' }}>
        {text}
      </T>
      {children}
    </View>
  );
}

/* ---------- Alttan açılan form sayfası ---------- */

export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} transparent={Platform.OS === 'web'}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14 }}>
            <T size={20} w="x" style={{ flex: 1, letterSpacing: -0.3 }}>
              {title}
            </T>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Kapat" style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={20} />
            </Pressable>
          </Row>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, gap: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export const s = StyleSheet.create({
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, backgroundColor: C.bg, color: C.ink, fontFamily: F.r },
  btn: { borderWidth: 1, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg },
  segmented: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 12, padding: 4 },
  segment: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 9 },
  segmentOn: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: 1, borderColor: C.line },
});
