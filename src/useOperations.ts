import { useState, useCallback, useMemo } from "react";

export type Operation<T extends string | number | symbol> = {
  readonly isPending: boolean;
  run: <R>(fn: () => Promise<R>) => Promise<R>;
};

// helper type to disable inference for T
type NoInfer<T> = [T][T extends any ? 0 : never];

/**
 * useOperations - manage multiple async operations like a multi-useTransition.
 * Real React hook: state updates cause automatic re-render.
 */
export function useOperations<T extends string | number | symbol>(
  keys: readonly NoInfer<T>[]
): Record<T, Operation<T>> {
  const [pending, setPending] = useState<Record<T, boolean>>(() =>
    keys.reduce((acc, k) => ({ ...acc, [k]: false }), {} as Record<T, boolean>)
  );

  const runFactory = useCallback(
    async <R>(key: T, fn: () => Promise<R>): Promise<R> => {
      setPending((p) => {
        if (p[key]) return p; // skip unnecessary updates
        return { ...p, [key]: true };
      });
      try {
        return await fn();
      } finally {
        setPending((p) => {
          if (!p[key]) return p;
          return { ...p, [key]: false };
        });
      }
    },
    []
  );

  return useMemo(() => {
    return keys.reduce((acc, key) => {
      acc[key] = {
        get isPending() {
          return pending[key];
        },
        run: <R>(fn: () => Promise<R>) => runFactory(key, fn),
      };
      return acc;
    }, {} as Record<T, Operation<T>>);
  }, [keys, pending, runFactory]);
}
