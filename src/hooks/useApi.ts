import { useCallback, useEffect, useRef, useState } from "react";

import api, { apiError } from "@/lib/api";

/**
 * GET loader with loading / error state. Re-fetches when `url` or the
 * serialised params change; `reload()` re-runs it after a mutation.
 * Pass `url = null` to skip.
 */
export function useApi<T>(url: string | null, params?: Record<string, unknown>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | undefined>();
  const key = JSON.stringify(params ?? {});
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!url) return;
    const id = ++seq.current;
    setLoading(true);
    try {
      const response = await api.get<T>(url, { params: JSON.parse(key) });
      if (id === seq.current) {
        setData(response.data);
        setError(null);
        setStatus(response.status);
      }
    } catch (err) {
      if (id === seq.current) {
        const info = apiError(err);
        setError(info.message);
        setStatus(info.status);
      }
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [url, key]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, setData, loading, error, status, reload: load };
}

export function useDebounced<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
