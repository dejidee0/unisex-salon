"use client";

import { useEffect, useRef, useState } from "react";
import { passionScript } from "@/demo/data";

export type Line = { id: number; from: "client" | "passion"; text: string };

const LOST = "This is only a design preview, so I know three answers so far. Try one of the suggestions.";

/** LOCAL FAKE. Replays scripted lines. It never calls a model and stores nothing. */
export function usePassion() {
  const [lines, setLines] = useState<Line[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const say = (text: string) => {
    const ask = text.trim();
    if (!ask || speaking) return;
    const reply = passionScript.find((s) => s.ask === ask)?.reply ?? LOST;
    setLines((l) => [...l, { id: l.length, from: "client", text: ask }]);
    setSpeaking(true);
    timers.current.push(
      setTimeout(() => setLines((l) => [...l, { id: l.length, from: "passion", text: reply }]), 700),
      setTimeout(() => setSpeaking(false), 700 + reply.length * 38),
    );
  };

  return { lines, speaking, say, latest: lines.findLast((l) => l.from === "passion") };
}
