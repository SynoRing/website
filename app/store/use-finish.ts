"use client";
import { useCallback, useEffect, useState } from "react";
import { finishes, type Finish } from "./product";

const storageKey = "syno-finish";

/** The chosen finish. The backdrop behind the ring takes its colours from it
    (`data-finish` on the root, `.finish-stage` in globals.css), and the choice
    carries from the home page to the store for the rest of the visit. */
export function useFinish() {
  const [finish, setFinish] = useState<Finish>("space-gray");

  const choose = useCallback((next: Finish) => {
    setFinish(next);
    document.documentElement.dataset.finish = next;
    try {
      sessionStorage.setItem(storageKey, next);
    } catch {
      // Storage can be blocked; the choice then lasts for this page only.
    }
  }, []);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(storageKey);
    } catch {
      return;
    }
    const match = finishes.find((item) => item.id === saved);
    if (match) choose(match.id);
  }, [choose]);

  return [finish, choose] as const;
}
