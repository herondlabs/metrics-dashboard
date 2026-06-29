"use client";

import { useEffect, useState } from "react";
import { loadOverview, type Overview } from "./data";

// Shared across tabs — DuckDB-WASM + the registered views are a module singleton,
// so each page just re-runs the (fast) queries against the in-memory parquet.
export function useOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadOverview().then(setData).catch((e) => setError(String(e?.message ?? e)));
  }, []);
  return { data, error };
}
