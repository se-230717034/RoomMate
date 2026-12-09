import { Pressable, Text } from 'react-native';
import { monthLabel, shiftMonth } from '../shared';
import { C, Row } from '../ui';

export function MonthNav({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 4 }}>
      <Pressable onPress={() => onChange(shiftMonth(month, -1))} hitSlop={10} style={{ padding: 8 }}>
        <Text style={{ fontSize: 20, color: C.primary }}>‹</Text>
      </Pressable>
      <Text style={{ fontWeight: '800', color: C.text, textTransform: 'capitalize' }}>{monthLabel(month)}</Text>
      <Pressable onPress={() => onChange(shiftMonth(month, 1))} hitSlop={10} style={{ padding: 8 }}>
        <Text style={{ fontSize: 20, color: C.primary }}>›</Text>
      </Pressable>
    </Row>
  );
}

/** Sağ altta yuvarlak "+" butonu */
export function Fab({ onPress, label = '+' }: { onPress: () => void; label?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel="Ekle"
      style={({ pressed }) => ({
        position: 'absolute',
        right: 18,
        bottom: 18,
        width: 58,
        height: 58,
        borderRadius: 29,
        backgroundColor: C.primary,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
        shadowColor: C.primary,
        shadowOpacity: 0.35,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 5,
      })}
    >
      <Text style={{ color: '#fff', fontSize: 30, fontWeight: '400', marginTop: -2 }}>{label}</Text>
    </Pressable>
  );
}
