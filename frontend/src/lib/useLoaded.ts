import { useEffect, useState } from "react";

/** A file that is loading (both null), loaded (`data`) or failed (`error`). */
export interface Loaded<T> {
  data: T | null;
  error: string | null;
}

/** Starts `load` once on mount. */
export function useLoaded<T>(load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<Loaded<T>>({ data: null, error: null });
  useEffect(() => {
    load()
      .then((data) => setState({ data, error: null }))
      .catch((e: unknown) => setState({ data: null, error: e instanceof Error ? e.message : String(e) }));
  }, []);
  return state;
}
