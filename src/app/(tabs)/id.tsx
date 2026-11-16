import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { useAuth } from '@/auth/AuthContext';
import { useData, useLoad } from '@/data/DataContext';
import { Button, Card, ListGroup, Row, SampleNote } from '@/ui/components';
import { MaryvilleMark } from '@/ui/MaryvilleMark';
import { Page } from '@/ui/Page';
import { radius, useTheme } from '@/ui/theme';

/**
 * Saints ID.
 *
 * Maryville's real Saints ID is a Transact Mobile Credential that lives in
 * Apple Wallet (iPhone / Apple Watch) and Google Wallet (Android). Students tap
 * their phone or watch at readers; that's what opens doors and pays. This app
 * shows the same card face and balances, and sends students to Wallet for the
 * real credential. It never draws its own barcode or QR code, which could be
 * mistaken for a working ID.
 */

const PLACES_IT_WORKS = 'Dining hall, Starbucks, Louie’s, the M Store, Simon Center workouts, residence halls and printing.';
const HELP_URL = 'https://community.maryville.edu/s/maryville-technology-support';
const SAINTS_ID_URL = 'https://www.maryville.edu/SaintsID';

export default function SaintsId() {
  const t = useTheme();
  const { session } = useAuth();
  const { isSample } = useData();
  const balances = useLoad((s) => s.balances());
  const [walletMsg, setWalletMsg] = useState<string | null>(null);
  const user = session?.user;
  const money = (n?: number) => (n == null ? '—' : `$${n.toFixed(2)}`);

  async function openWallet() {
    setWalletMsg(null);
    // iPhone: opens the Wallet app. Android: opens Google Wallet.
    const url = Platform.OS === 'ios' ? 'shoebox://' : 'https://wallet.google.com/';
    try {
      await Linking.openURL(url);
    } catch {
      setWalletMsg(`Open the ${Platform.OS === 'ios' ? 'Wallet' : 'Google Wallet'} app and choose your Saints ID.`);
    }
  }

  return (
    <Page title="Saints ID" subtitle="Your Maryville ID, Dining Dollars and Saint Dollars.">
      {/* Card face, matching the Saints ID in Apple Wallet */}
      <View style={styles.card} accessibilityLabel={`Saints ID for ${user?.name ?? 'student'}`}>
        <View style={styles.cardTop}>
          <View style={styles.logoBox}><MaryvilleMark size={26} /></View>
          <View>
            <Text style={styles.brand}>MARYVILLE</Text>
            <Text style={styles.brandSub}>U N I V E R S I T Y</Text>
          </View>
        </View>

        <View style={styles.band}>
          <Facets />
        </View>
        <View style={styles.photo}>
          <Text style={styles.initials}>{initials(user?.name)}</Text>
        </View>

        <Text style={styles.name}>{user?.name ?? 'Student'}</Text>
        <Text style={styles.role}>{user?.role ?? 'Student'}</Text>

        <View style={styles.balances}>
          <Field label="DINING DOLLARS" value={money(balances.data?.diningDollars)} />
          <Field label="SAINT DOLLARS" value={money(balances.data?.saintDollars)} />
          <Field label="PRINT DOLLARS" value={money(balances.data?.printBalance)} />
        </View>
        {user?.major ? <Field label={user.school ?? 'MAJOR'} value={user.major} /> : null}
      </View>

      {isSample ? <SampleNote text="Balances are sample data until the campus card system is connected." /> : null}

      {/* The real credential */}
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={[styles.tapIcon, { backgroundColor: t.tile.red }]}>
            <Feather name="smartphone" size={20} color={t.icon.red} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Tap to use your ID</Text>
            <Text style={{ color: t.muted, fontSize: 13, marginTop: 2, lineHeight: 18 }}>
              Hold your {Platform.OS === 'ios' ? 'iPhone or Apple Watch' : 'phone'} near the reader. Your Saints ID is in {Platform.OS === 'ios' ? 'Apple Wallet' : 'Google Wallet'}.
            </Text>
          </View>
        </View>
        <Button label={`Open ${Platform.OS === 'ios' ? 'Apple Wallet' : 'Google Wallet'}`} onPress={openWallet} />
        {walletMsg ? <Text style={{ color: t.muted, fontSize: 13 }}>{walletMsg}</Text> : null}
        <Text style={{ color: t.muted, fontSize: 12.5, lineHeight: 18 }}>Works at: {PLACES_IT_WORKS}</Text>
      </Card>

      <ListGroup>
        <Row first title="Haven’t added your Saints ID yet?" detail="See Maryville’s Saints ID setup page" onPress={() => Linking.openURL(SAINTS_ID_URL)}
          right={<Feather name="external-link" size={16} color={t.muted} />} />
        <Row title="Lost phone or ID not working" detail="DLX Service Desk (technology support)" onPress={() => Linking.openURL(HELP_URL)}
          right={<Feather name="external-link" size={16} color={t.muted} />} />
      </ListGroup>
    </Page>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={[styles.fieldLabel, { paddingRight: 0 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{label}</Text>
      <Text style={styles.fieldValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

/** Red faceted band, in the style of the Saints ID card. */
function Facets() {
  const reds = ['#B3141E', '#D22B2B', '#8E0F17', '#E04A3A', '#A3121C'];
  const tris: string[] = [];
  for (let i = 0; i < 8; i++) {
    const x = i * 50;
    tris.push(`${x},0 ${x + 50},0 ${x + 25},50`, `${x + 25},50 ${x + 75},50 ${x + 50},0`, `${x},100 ${x + 50},100 ${x + 25},50`, `${x + 25},50 ${x + 75},50 ${x + 50},100`);
  }
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 100" preserveAspectRatio="xMidYMid slice">
      {tris.map((pts, i) => (
        <Polygon key={i} points={pts} fill={reds[(i * 7) % reds.length]} />
      ))}
    </Svg>
  );
}

function initials(name?: string) {
  if (!name) return 'S';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

const CARD_GREY = '#55585B';

const styles = StyleSheet.create({
  card: { backgroundColor: CARD_GREY, borderRadius: radius.md, overflow: 'hidden', paddingBottom: 22, gap: 4 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  logoBox: { width: 38, height: 38, borderRadius: 8, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#FFFFFF', fontWeight: '800', fontSize: 17, letterSpacing: 1 },
  brandSub: { color: '#FFFFFF', opacity: 0.85, fontSize: 8, marginTop: 1 },
  band: { height: 96, width: '100%' },
  photo: {
    width: 104, height: 104, borderRadius: 52, marginTop: -60, alignSelf: 'center',
    backgroundColor: '#E9E4DF', borderWidth: 4, borderColor: CARD_GREY, alignItems: 'center', justifyContent: 'center',
  },
  initials: { fontSize: 36, fontWeight: '800', color: CARD_GREY },
  name: { color: '#FFFFFF', fontSize: 22, fontWeight: '700', textAlign: 'center', marginTop: 8 },
  role: { color: '#FFFFFF', opacity: 0.9, fontSize: 16, textAlign: 'center', marginBottom: 14 },
  balances: { flexDirection: 'row', marginBottom: 12, marginRight: -8 },
  fieldLabel: { color: '#FFFFFF', opacity: 0.85, fontSize: 9.5, fontWeight: '700', letterSpacing: 0.2, paddingHorizontal: 16 },
  fieldValue: { color: '#FFFFFF', fontSize: 18, marginTop: 2, paddingHorizontal: 16, fontVariant: ['tabular-nums'] },
  tapIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
