import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { loginConfigured } from '@/config';
import { MaryvilleMark } from '@/ui/MaryvilleMark';
import { useTheme } from '@/ui/theme';

export default function SignIn() {
  const { signIn, signInDemo, error } = useAuth();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const [busy, setBusy] = useState(false);

  const onSignIn = async () => {
    setBusy(true);
    await signIn();
    setBusy(false);
  };

  return (
    <View style={[styles.screen, { backgroundColor: t.red, paddingTop: insets.top + 60, paddingBottom: insets.bottom + 24 }]}>
      <View style={{ gap: 18 }}>
        <View style={styles.logo}><MaryvilleMark size={40} /></View>
        <View>
          <Text style={styles.brand}>Maryville</Text>
          <Text style={styles.brandSub}>UNIVERSITY</Text>
        </View>
        <Text style={styles.lede}>Canvas, dining, your Saints ID and campus services in one place.</Text>
      </View>

      <View style={{ gap: 12 }}>
        {error ? (
          <View style={styles.error}>
            <Feather name="alert-circle" size={16} color="#FFFFFF" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          onPress={onSignIn}
          disabled={busy || !loginConfigured}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, { opacity: !loginConfigured ? 0.6 : pressed ? 0.9 : 1 }]}
        >
          {busy ? <ActivityIndicator color={t.red} /> : <Text style={[styles.primaryText, { color: t.red }]}>Sign in with Maryville</Text>}
        </Pressable>

        {!loginConfigured ? (
          <Text style={styles.hint}>Maryville login isn’t connected yet. Ask IT for the login settings (see docs/IT-REQUEST.md).</Text>
        ) : null}

        {(!loginConfigured || __DEV__) && (
          <Pressable onPress={signInDemo} accessibilityRole="button" style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.8 }]}>
            <Text style={styles.secondaryText}>Explore in demo mode</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24, justifyContent: 'space-between' },
  logo: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#FFFFFF', fontSize: 34, fontWeight: '800' },
  brandSub: { color: '#FFFFFF', opacity: 0.85, fontSize: 12, letterSpacing: 4, marginTop: 2 },
  lede: { color: '#FFFFFF', opacity: 0.92, fontSize: 17, lineHeight: 24, maxWidth: 320 },
  primary: { height: 54, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 16, fontWeight: '800' },
  secondary: { height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  hint: { color: '#FFFFFF', opacity: 0.85, fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  error: { flexDirection: 'row', gap: 8, backgroundColor: 'rgba(0,0,0,0.25)', padding: 12, borderRadius: 12, alignItems: 'flex-start' },
  errorText: { color: '#FFFFFF', fontSize: 13, flex: 1, lineHeight: 18 },
});
