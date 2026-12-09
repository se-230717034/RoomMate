import { Pressable } from 'react-native';
import { monthLabel, shiftMonth } from '../shared';
import { C, Icon, Row, T } from '../ui';

export function MonthNav({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const label = monthLabel(month);
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Pressable onPress={() => onChange(shiftMonth(month, -1))} hitSlop={12} accessibilityLabel="Önceki ay" style={{ padding: 6 }}>
        <Icon name="chevron-back" color={C.muted} />
      </Pressable>
      <T w="b" size={16}>
        {label.charAt(0).toLocaleUpperCase('tr-TR') + label.slice(1)}
      </T>
      <Pressable onPress={() => onChange(shiftMonth(month, 1))} hitSlop={12} accessibilityLabel="Sonraki ay" style={{ padding: 6 }}>
        <Icon name="chevron-forward" color={C.muted} />
      </Pressable>
    </Row>
  );
}
