import * as AuthSession from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { config, loginConfigured } from '@/config';
import { sampleStudent } from '@/data/sample';
import type { Student } from '@/data/types';

/**
 * Maryville login using OpenID Connect (authorization code + PKCE).
 *
 * This works with the common university login providers (Microsoft Entra ID,
 * Okta, Ping, Shibboleth with OIDC). IT registers the app as a "public / native"
 * client with the redirect URI `maryville://auth` and gives you the issuer URL
 * and client ID. No client secret is used or needed.
 *
 * Until those values are set, the app offers demo mode with a sample student.
 */
WebBrowser.maybeCompleteAuthSession();

type Session = {
  mode: 'live' | 'demo';
  user: Student;
  accessToken?: string;
  refreshToken?: string;
  idToken?: string;
  issuedAt?: number;
  expiresIn?: number;
};

type AuthState = {
  status: 'loading' | 'signedOut' | 'signedIn';
  session: Session | null;
  error: string | null;
  signIn: () => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Current access token for API calls, refreshed if it has expired. */
  getAccessToken: () => Promise<string | null>;
};

const STORE_KEY = 'maryville.session';
const AuthContext = createContext<AuthState | null>(null);

// SecureStore keeps tokens in the iOS Keychain / Android Keystore.
// It isn't available on web, where the session is kept in memory only.
const vault = {
  async get() {
    if (Platform.OS === 'web') return null;
    try { return await SecureStore.getItemAsync(STORE_KEY); } catch { return null; }
  },
  async set(value: string) {
    if (Platform.OS === 'web') return;
    try { await SecureStore.setItemAsync(STORE_KEY, value); } catch {}
  },
  async clear() {
    if (Platform.OS === 'web') return;
    try { await SecureStore.deleteItemAsync(STORE_KEY); } catch {}
  },
};

export const redirectUri = AuthSession.makeRedirectUri({ scheme: 'maryville', path: 'auth' });
const scopes = ['openid', 'profile', 'email', 'offline_access', ...config.authExtraScopes.split(' ').filter(Boolean)];

function decodeJwt(token: string): Record<string, any> {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '='))
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    return JSON.parse(json);
  } catch {
    return {};
  }
}

function studentFromClaims(claims: Record<string, any>): Student {
  const name: string = claims.name ?? [claims.given_name, claims.family_name].filter(Boolean).join(' ') ?? 'Saint';
  return {
    id: String(claims.sub ?? claims.oid ?? ''),
    name: name || 'Saint',
    firstName: claims.given_name ?? (name.split(' ')[0] || 'Saint'),
    email: claims.email ?? claims.preferred_username ?? claims.upn ?? '',
    // Student ID / program usually come from the Saints API, not the login token.
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthState['status']>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback(async (next: Session | null) => {
    setSession(next);
    setStatus(next ? 'signedIn' : 'signedOut');
    if (next) await vault.set(JSON.stringify(next));
    else await vault.clear();
  }, []);

  // Restore a saved session on launch.
  useEffect(() => {
    (async () => {
      const raw = await vault.get();
      if (!raw) return setStatus('signedOut');
      try {
        setSession(JSON.parse(raw));
        setStatus('signedIn');
      } catch {
        await vault.clear();
        setStatus('signedOut');
      }
    })();
  }, []);

  const signIn = useCallback(async () => {
    setError(null);
    if (!loginConfigured) {
      setError('Maryville login isn’t set up yet. Use demo mode for now.');
      return;
    }
    try {
      const discovery = await AuthSession.fetchDiscoveryAsync(config.authIssuer);
      const request = new AuthSession.AuthRequest({
        clientId: config.authClientId,
        scopes,
        redirectUri,
        usePKCE: true,
      });
      const result = await request.promptAsync(discovery);
      if (result.type !== 'success') {
        if (result.type === 'error') setError(result.error?.message ?? 'Sign-in failed. Please try again.');
        return;
      }
      const tokens = await AuthSession.exchangeCodeAsync(
        {
          clientId: config.authClientId,
          code: result.params.code,
          redirectUri,
          extraParams: request.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
        },
        discovery,
      );
      let claims = tokens.idToken ? decodeJwt(tokens.idToken) : {};
      if (discovery.userInfoEndpoint) {
        try {
          claims = { ...claims, ...(await AuthSession.fetchUserInfoAsync(tokens, discovery)) };
        } catch {
          // Some providers (e.g. Entra ID with a custom API scope) don't allow userinfo; the ID token is enough.
        }
      }
      await save({
        mode: 'live',
        user: studentFromClaims(claims),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        idToken: tokens.idToken,
        issuedAt: tokens.issuedAt,
        expiresIn: tokens.expiresIn,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? `Couldn’t reach Maryville login: ${e.message}`
          : 'Couldn’t reach Maryville login. Check your connection and try again.',
      );
    }
  }, [save]);

  const signInDemo = useCallback(() => save({ mode: 'demo', user: sampleStudent }), [save]);
  const signOut = useCallback(() => save(null), [save]);

  const getAccessToken = useCallback(async () => {
    if (!session || session.mode !== 'live' || !session.accessToken) return null;
    const fresh = AuthSession.TokenResponse.isTokenFresh({
      issuedAt: session.issuedAt ?? 0,
      expiresIn: session.expiresIn,
    });
    if (fresh || !session.refreshToken) return session.accessToken;
    try {
      const discovery = await AuthSession.fetchDiscoveryAsync(config.authIssuer);
      const t = await AuthSession.refreshAsync(
        { clientId: config.authClientId, refreshToken: session.refreshToken, scopes },
        discovery,
      );
      await save({
        ...session,
        accessToken: t.accessToken,
        refreshToken: t.refreshToken ?? session.refreshToken,
        issuedAt: t.issuedAt,
        expiresIn: t.expiresIn,
      });
      return t.accessToken;
    } catch {
      await save(null); // refresh failed: ask the student to sign in again
      return null;
    }
  }, [session, save]);

  const value = useMemo(
    () => ({ status, session, error, signIn, signInDemo, signOut, getAccessToken }),
    [status, session, error, signIn, signInDemo, signOut, getAccessToken],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
