import { View } from 'react-native';
import { C, Row, T } from '../ui';

/** Logo: iki yarım çatı birleşip tek ev oluyor (iki ev arkadaşı, tek ev) */
export function Brand({ size = 28 }: { size?: number }) {
  const u = size / 28;
  return (
    <Row gap={10 * u}>
      <View style={{ width: 30 * u, height: 26 * u }}>
        <View style={{ position: 'absolute', left: 0, bottom: 0, width: 15 * u, height: 16 * u, backgroundColor: C.ink, borderTopLeftRadius: 2 }} />
        <View style={{ position: 'absolute', right: 0, bottom: 0, width: 15 * u, height: 16 * u, backgroundColor: C.green, borderTopRightRadius: 2 }} />
        <View
          style={{
            position: 'absolute',
            left: 4 * u,
            top: 0,
            width: 22 * u,
            height: 22 * u,
            transform: [{ rotate: '45deg' }],
            borderTopWidth: 4 * u,
            borderLeftWidth: 4 * u,
            borderColor: C.ink,
          }}
        />
      </View>
      <T size={size} w="x" style={{ letterSpacing: -0.8 * u, lineHeight: size * 1.1 }}>
        RoomMate
      </T>
    </Row>
  );
}
