"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const saver = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/** True when the phone asks for less motion or less data. */
export function useStill() {
  return useSyncExternalStore(
    (changed) => {
      const m = matchMedia(QUERY);
      m.addEventListener("change", changed);
      return () => m.removeEventListener("change", changed);
    },
    () => matchMedia(QUERY).matches || saver(),
    () => false,
  );
}
