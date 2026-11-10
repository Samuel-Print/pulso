import { useCallback, useEffect, useState } from 'react';
import { parseApiError } from '../../shared/utils/apiError';
import { getOwnEstablishments } from '../services/catalogService';
import type { OwnEstablishment } from '../types';

type State =
  | { status: 'loading' }
  | { status: 'ready'; items: OwnEstablishment[] }
  | { status: 'error'; mensaje: string };

// Loads the establishments of the signed-in seller (a product needs one).
// "enabled = false" skips the request (e.g. when editing, the product already knows its establishment)
export function useOwnEstablishments(enabled = true) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    getOwnEstablishments()
      .then((items) => {
        if (!cancelled) setState({ status: 'ready', items });
      })
      .catch((error) => {
        if (!cancelled) setState({ status: 'error', mensaje: parseApiError(error).mensaje });
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return {
    establishments: state.status === 'ready' ? state.items : [],
    loading: enabled && state.status === 'loading',
    error: state.status === 'error' ? state.mensaje : null,
    retry,
  };
}
