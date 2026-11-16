import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useAuth } from '@/auth/AuthContext';
import { apiConfigured } from '@/config';
import { apiSource } from './api';
import { sampleSource } from './sample';
import type { DataSource } from './types';

type DataState = { source: DataSource; isSample: boolean };
const DataContext = createContext<DataState>({ source: sampleSource, isSample: true });

/** Picks real data (Saints API) for signed-in students when it's configured, otherwise sample data. */
export function DataProvider({ children }: { children: ReactNode }) {
  const { session, getAccessToken } = useAuth();
  const live = apiConfigured && session?.mode === 'live';
  const value = useMemo<DataState>(
    () => (live ? { source: apiSource(getAccessToken), isSample: false } : { source: sampleSource, isSample: true }),
    [live, getAccessToken],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  return useContext(DataContext);
}

/** Loads one piece of data. `load` picks what to load from the data source. */
export function useLoad<T>(load: (s: DataSource) => Promise<T>) {
  const { source } = useData();
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({
    data: null,
    error: null,
    loading: true,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadRef.current(source).then(
      (data) => !cancelled && setState({ data, error: null, loading: false }),
      (e) =>
        !cancelled &&
        setState({ data: null, error: e instanceof Error ? e.message : 'Something went wrong loading this.', loading: false }),
    );
    return () => {
      cancelled = true;
    };
  }, [source, attempt]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, reload };
}
