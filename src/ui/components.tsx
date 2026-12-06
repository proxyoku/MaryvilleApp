import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import type { IconName } from '@/home/services';
import { radius, useTheme, type Tone } from './theme';

export function ToneIcon({ icon, tone, size = 52, iconSize = 22 }: { icon: IconName; tone: Tone; size?: number; iconSize?: number }) {
  const t = useTheme();
  return (
    // Decorative: the service name next to it is what screen readers announce.
    <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={{ width: size, height: size, borderRadius: size * 0.29, backgroundColor: t.tile[tone], alignItems: 'center', justifyContent: 'center' }}>
      <Feather name={icon} size={iconSize} color={t.icon[tone]} />
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const t = useTheme();
  const base = [styles.card, { backgroundColor: t.surface }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && { opacity: 0.85 }]} accessibilityRole="button">
      {children}
    </Pressable>
  );
}

/** A white rounded list with hairline separators between rows. */
export function ListGroup({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.surface, padding: 0, overflow: 'hidden' }]}>{children}</View>;
}

export function Row({
  title, detail, left, right, onPress, first, detailLines = 2, accessibilityHint,
}: { title: string; detail?: string; left?: ReactNode; right?: ReactNode; onPress?: () => void; first?: boolean; detailLines?: number; accessibilityHint?: string }) {
  const t = useTheme();
  // Screen readers read the row as one item: "Title, detail".
  const a11yLabel = detail ? `${title}, ${detail.replace(/\n/g, ', ')}` : title;
  const content = (
    <>
      {left}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.rowTitle, { color: t.text }]} numberOfLines={1}>{title}</Text>
        {detail ? <Text style={[styles.rowDetail, { color: t.muted }]} numberOfLines={detailLines}>{detail}</Text> : null}
      </View>
      {right}
    </>
  );
  const style = [styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }];
  if (!onPress) return <View style={style} accessible accessibilityLabel={a11yLabel}>{content}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [style, pressed && { backgroundColor: t.chip }]} accessibilityRole="button"
      accessibilityLabel={a11yLabel} accessibilityHint={accessibilityHint}>
      {content}
    </Pressable>
  );
}

export function Pill({ label, kind }: { label: string; kind: 'ok' | 'warn' | 'off' }) {
  const t = useTheme();
  const fg = kind === 'ok' ? t.ok : kind === 'warn' ? t.warn : t.muted;
  const bg = kind === 'ok' ? t.okBg : kind === 'warn' ? t.warnBg : t.chip;
  return (
    <View style={[styles.pill, { backgroundColor: bg }]} accessible accessibilityLabel={label}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />
      <Text style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const t = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: t.text }]} accessibilityRole="header">{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${action}, ${title}`}>
          <Text style={{ color: t.accentText, fontWeight: '700', fontSize: 13 }}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Button({ label, onPress, variant = 'primary', disabled, accessibilityHint }: {
  label: string; onPress: () => void; variant?: 'primary' | 'secondary'; disabled?: boolean;
  /** Read by screen readers after the label, e.g. "Calls Public Safety". */
  accessibilityHint?: string;
}) {
  const t = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: primary ? t.red : t.chip, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
      ]}
    >
      <Text style={{ color: primary ? '#FFFFFF' : t.text, fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

/** Shown on screens while the app is using sample data, so nobody mistakes it for real data. */
export function SampleNote({ text = 'Canvas, balances and classes are sample data until Maryville systems are connected. Dining hours are real.' }: { text?: string }) {
  const t = useTheme();
  return (
    <View style={[styles.note, { backgroundColor: t.warnBg }]} accessible accessibilityRole="text" accessibilityLabel={text}>
      <Feather name="info" size={14} color={t.warn} />
      <Text style={{ color: t.warn, fontSize: 12, fontWeight: '600', flex: 1 }}>{text}</Text>
    </View>
  );
}

export function LoadState({ loading, error, onRetry }: { loading: boolean; error: string | null; onRetry: () => void }) {
  const t = useTheme();
  if (loading) return <View style={{ padding: 20 }}><ActivityIndicator color={t.red} accessibilityLabel="Loading" /></View>;
  if (error)
    return (
      <View style={{ padding: 16, gap: 10 }}>
        <Text style={{ color: t.muted, fontSize: 13 }}>{error}</Text>
        <Button label="Try again" variant="secondary" onPress={onRetry} />
      </View>
    );
  return null;
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/** "Today", "Tomorrow", or a short weekday like "Fri". */
export function relativeDay(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(d) - start(today)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: 16,
    shadowColor: '#3C0A14',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 16 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
  rowDetail: { fontSize: 13, marginTop: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  button: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: radius.sm },
});
