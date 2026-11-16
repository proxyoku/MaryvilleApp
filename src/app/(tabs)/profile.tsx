import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthContext';
import { useHomeLayout } from '@/home/HomeLayoutContext';
import type { Audience } from '@/home/services';
import { Card, ListGroup, Row, ToneIcon } from '@/ui/components';
import { Page } from '@/ui/Page';
import { radius, useTheme } from '@/ui/theme';

/** Team tools show in development builds, or in any build with EXPO_PUBLIC_TEAM_TOOLS=1. */
const showTeamTools = __DEV__ || process.env.EXPO_PUBLIC_TEAM_TOOLS === '1';

export default function Profile() {
  const t = useTheme();
  const router = useRouter();
  const { session, signOut } = useAuth();
  const { audience, setAudience } = useHomeLayout();

  const option = (value: Audience, label: string) => {
    const on = audience === value;
    return (
      <Pressable
        onPress={() => setAudience(value)}
        accessibilityRole="radio"
        accessibilityState={{ selected: on }}
        style={[styles.segBtn, on && { backgroundColor: t.surface, shadowOpacity: 0.08 }]}
      >
        <Text style={{ fontWeight: '700', fontSize: 14, color: on ? t.text : t.muted }}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <Page title="Profile" subtitle={session?.user.email || session?.user.name}>
      {session?.mode === 'demo' ? (
        <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Feather name="info" size={16} color={t.muted} />
          <Text style={{ color: t.muted, fontSize: 13, flex: 1 }}>You’re in demo mode with a sample student.</Text>
        </Card>
      ) : null}

      <Card style={{ gap: 12 }}>
        <View>
          <Text style={{ fontWeight: '700', fontSize: 15, color: t.text }}>How do you get to campus?</Text>
          <Text style={{ color: t.muted, fontSize: 13, marginTop: 2 }}>Sets your home screen shortcuts. You can still edit them.</Text>
        </View>
        <View style={[styles.seg, { backgroundColor: t.chip }]}>
          {option('resident', 'I live on campus')}
          {option('commuter', 'I commute')}
        </View>
      </Card>

      <ListGroup>
        <Row first title="Customize home screen" detail="Pick and reorder your 5 shortcuts" onPress={() => router.push('/customize')}
          left={<ToneIcon icon="sliders" tone="red" size={40} iconSize={18} />} right={<Feather name="chevron-right" size={18} color={t.muted} />} />
        <Row title="Notifications" onPress={() => router.push('/notifications')}
          left={<ToneIcon icon="bell" tone="amber" size={40} iconSize={18} />} right={<Feather name="chevron-right" size={18} color={t.muted} />} />
        {showTeamTools ? (
          <Row title="Place building pins" detail="Team tool: record building positions on campus" onPress={() => router.push('/pin-tool')}
            left={<ToneIcon icon="map-pin" tone="green" size={40} iconSize={18} />} right={<Feather name="chevron-right" size={18} color={t.muted} />} />
        ) : null}
        <Row title="Sign out" onPress={signOut}
          left={<ToneIcon icon="log-out" tone="grey" size={40} iconSize={18} />} />
      </ListGroup>
    </Page>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', borderRadius: radius.md, padding: 4, gap: 4 },
  segBtn: { flex: 1, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0, shadowRadius: 4 },
});
