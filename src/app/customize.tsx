import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useHomeLayout } from '@/home/HomeLayoutContext';
import { ALL_SERVICE_IDS, MAX_SHORTCUTS, PRESETS, SERVICES, type Audience, type ServiceId } from '@/home/services';
import { Button, ListGroup, Row, ToneIcon } from '@/ui/components';
import { ReorderList } from '@/ui/ReorderList';
import { radius, useTheme } from '@/ui/theme';

/** Pick which services are on the home screen and in what order. Changes apply when you tap Save. */
export default function Customize() {
  const t = useTheme();
  const router = useRouter();
  const layout = useHomeLayout();
  const [audience, setAudience] = useState<Audience>(layout.audience);
  const [draft, setDraft] = useState<ServiceId[]>(layout.shortcuts);
  const [dragging, setDragging] = useState(false);

  const available = ALL_SERVICE_IDS.filter((id) => !draft.includes(id));
  const full = draft.length >= MAX_SHORTCUTS;

  const applyPreset = (a: Audience) => {
    setAudience(a);
    setDraft(PRESETS[a]);
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= draft.length) return;
    const next = [...draft];
    [next[i], next[j]] = [next[j], next[i]];
    setDraft(next);
  };
  const save = () => {
    layout.saveLayout(audience, draft);
    router.back();
  };

  const preset = (value: Audience, label: string) => {
    const on = audience === value;
    return (
      <Pressable onPress={() => applyPreset(value)} accessibilityRole="radio" accessibilityState={{ selected: on }}
        style={[styles.segBtn, on && { backgroundColor: t.surface }]}>
        <Text style={{ fontWeight: '700', fontSize: 14, color: on ? t.text : t.muted }}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }} scrollEnabled={!dragging}>
      <Text style={[styles.label, { color: t.muted }]}>Start from</Text>
      <View style={[styles.seg, { backgroundColor: t.chip }]}>
        {preset('resident', 'On campus')}
        {preset('commuter', 'Commuter')}
      </View>

      <Text style={[styles.label, { color: t.muted }]}>On your home screen · {draft.length}/{MAX_SHORTCUTS}</Text>
      <Text style={{ color: t.muted, fontSize: 12.5, marginTop: -6 }}>Drag the handle to reorder. “More” always stays last.</Text>
      <ListGroup>
        {draft.length === 0 ? (
          <Row first title="No shortcuts yet" detail="Add up to 5 from the list below." />
        ) : (
          <ReorderList
            items={draft}
            onChange={setDraft}
            onDragChange={setDragging}
            renderRow={(id, i) => (
              <>
                <ToneIcon icon={SERVICES[id].icon} tone={SERVICES[id].tone} size={36} iconSize={17} />
                <Text style={{ flex: 1, color: t.text, fontWeight: '600', fontSize: 15 }} numberOfLines={1}>{SERVICES[id].name}</Text>
                <IconButton icon="chevron-up" label={`Move ${SERVICES[id].name} up`} disabled={i === 0} onPress={() => move(i, -1)} />
                <IconButton icon="chevron-down" label={`Move ${SERVICES[id].name} down`} disabled={i === draft.length - 1} onPress={() => move(i, 1)} />
                <IconButton icon="minus" tone="red" label={`Remove ${SERVICES[id].name}`} onPress={() => setDraft(draft.filter((x) => x !== id))} />
              </>
            )}
          />
        )}
      </ListGroup>

      <Text style={[styles.label, { color: t.muted }]}>Available in More</Text>
      <ListGroup>
        {available.map((id, i) => (
          <Row key={id} first={i === 0} title={SERVICES[id].name} detail={SERVICES[id].description}
            left={<ToneIcon icon={SERVICES[id].icon} tone={SERVICES[id].tone} size={36} iconSize={17} />}
            right={<IconButton icon="plus" tone="green" label={`Add ${SERVICES[id].name}`} disabled={full} onPress={() => setDraft([...draft, id])} />} />
        ))}
      </ListGroup>
      {full ? <Text style={{ color: t.muted, fontSize: 12.5 }}>Your 5 slots are full. Remove one to add another.</Text> : null}

      <Button label="Save home screen" onPress={save} />
    </ScrollView>
  );
}

function IconButton({ icon, label, onPress, disabled, tone }: { icon: 'chevron-up' | 'chevron-down' | 'minus' | 'plus'; label: string; onPress: () => void; disabled?: boolean; tone?: 'red' | 'green' }) {
  const t = useTheme();
  const bg = tone ? t.tile[tone] : t.chip;
  const fg = tone ? t.icon[tone] : t.muted;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={[styles.iconBtn, { backgroundColor: bg, opacity: disabled ? 0.35 : 1 }]}>
      <Feather name={icon} size={16} color={fg} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 6, marginLeft: 4 },
  seg: { flexDirection: 'row', borderRadius: radius.md, padding: 4, gap: 4 },
  segBtn: { flex: 1, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  iconBtn: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
