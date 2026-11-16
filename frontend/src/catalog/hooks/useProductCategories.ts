import { useCallback, useEffect, useState } from 'react';
import { parseApiError } from '../../shared/utils/apiError';
import { getProductCategories } from '../services/catalogService';

type State =
  | { status: 'loading' }
  | { status: 'ready'; items: string[] }
  | { status: 'error'; mensaje: string };

// Loads the active categories (names) for the category selector of the product form
export function useProductCategories() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getProductCategories()
      .then((items) => {
        if (!cancelled) setState({ status: 'ready', items });
      })
      .catch((error) => {
        if (!cancelled) setState({ status: 'error', mensaje: parseApiError(error).mensaje });
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return {
    categories: state.status === 'ready' ? state.items : [],
    loading: state.status === 'loading',
    error: state.status === 'error' ? state.mensaje : null,
    retry,
  };
}
