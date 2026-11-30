import { useEffect, useState } from "react";

interface Settled<T> {
  readonly key: string | null;
  readonly data?: T;
  readonly error?: unknown;
}

export interface AsyncResult<T> {
  readonly data: T | null;
  readonly error: unknown;
  readonly loading: boolean;
}

export const useAsync = <T>(key: string | null, load: (key: string) => Promise<T>): AsyncResult<T> => {
  const [settled, setSettled] = useState<Settled<T>>({ key: null });

  useEffect(() => {
    if (key === null) return undefined;
    let live = true;
    load(key).then(
      (data) => {
        if (live) setSettled({ key, data });
      },
      (error: unknown) => {
        if (live) setSettled({ key, error });
      },
    );
    return () => {
      live = false;
    };
  }, [key, load]);

  const current = key !== null && settled.key === key;
  return {
    data: current ? (settled.data ?? null) : null,
    error: current ? (settled.error ?? null) : null,
    loading: key !== null && !current,
  };
};
