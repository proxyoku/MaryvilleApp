import { Feather } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';

import { useTheme } from './theme';

const ROW_HEIGHT = 60;

/**
 * A list you can reorder by dragging the grip handle.
 * Built on React Native's PanResponder, so it needs no extra native libraries.
 * Rows have a fixed height, which keeps the math simple.
 */
export function ReorderList<T extends string>({
  items, onChange, renderRow, onDragChange,
}: {
  items: T[];
  onChange: (next: T[]) => void;
  renderRow: (item: T, index: number) => ReactNode;
  /** Lets the parent turn off scrolling while a row is being dragged. */
  onDragChange?: (dragging: boolean) => void;
}) {
  const t = useTheme();
  const [dragging, setDragging] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [dy] = useState(() => new Animated.Value(0));

  // Keep latest values for the gesture callbacks, which are created once per row.
  const latest = useRef({ items, onChange, onDragChange });
  useEffect(() => {
    latest.current = { items, onChange, onDragChange };
  });

  // One responder per row position, created once so a drag survives re-renders.
  const count = items.length;
  const responders = useMemo(() => {
    function makeResponder(index: number) {
      return PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          dy.setValue(0);
          setDragging(index);
          setHover(index);
          latest.current.onDragChange?.(true);
        },
        onPanResponderMove: (_e, g) => {
          dy.setValue(g.dy);
          const target = clamp(index + Math.round(g.dy / ROW_HEIGHT), 0, latest.current.items.length - 1);
          setHover(target);
        },
        onPanResponderRelease: (_e, g) => {
          const { items: list, onChange: change } = latest.current;
          const target = clamp(index + Math.round(g.dy / ROW_HEIGHT), 0, list.length - 1);
          if (target !== index) {
            const next = [...list];
            const [moved] = next.splice(index, 1);
            next.splice(target, 0, moved);
            change(next);
          }
          setDragging(null);
          setHover(null);
          dy.setValue(0);
          latest.current.onDragChange?.(false);
        },
        onPanResponderTerminate: () => {
          setDragging(null);
          setHover(null);
          dy.setValue(0);
          latest.current.onDragChange?.(false);
        },
      });
    }
    // The responders only read `latest` inside gesture callbacks, never during render.
    // eslint-disable-next-line react-hooks/refs
    return Array.from({ length: count }, (_, i) => makeResponder(i));
  }, [count, dy]);

  return (
    <View>
      {items.map((item, i) => {
        const isDragging = dragging === i;
        // Rows between the dragged row and its target slide over by one slot.
        let shift = 0;
        if (dragging !== null && hover !== null && !isDragging) {
          if (dragging < hover && i > dragging && i <= hover) shift = -ROW_HEIGHT;
          if (dragging > hover && i < dragging && i >= hover) shift = ROW_HEIGHT;
        }
        const responder = responders[i];
        return (
          <Animated.View
            key={item}
            style={[
              styles.row,
              { backgroundColor: t.surface, borderTopColor: t.line, borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth },
              isDragging
                ? { zIndex: 10, transform: [{ translateY: dy }], shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10, elevation: 6 }
                : { transform: [{ translateY: shift }] },
            ]}
          >
            <View {...responder.panHandlers} style={styles.handle} accessibilityLabel="Drag to reorder" hitSlop={8}>
              <Feather name="menu" size={18} color={t.muted} />
            </View>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>{renderRow(item, i)}</View>
          </Animated.View>
        );
      })}
    </View>
  );
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

const styles = StyleSheet.create({
  row: { height: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  handle: { width: 44, height: ROW_HEIGHT, alignItems: 'center', justifyContent: 'center' },
});
