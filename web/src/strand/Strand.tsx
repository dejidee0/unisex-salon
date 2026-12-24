"use client";

import { useEffect, useRef } from "react";
import { dimmed, drape, smooth, type Point } from "./curve";

type Props = {
  /** hang: falls from the top and sways. coil: winds up with progress. wave: lies flat and speaks. */
  mode: "hang" | "coil" | "wave";
  /** Thickness as a share of the smaller side of the box. */
  thickness: number;
  /** hang: where it hangs, 0 to 1 across the box. */
  anchor?: number;
  /** hang: how far down it reaches. */
  reach?: number;
  /** hang: quieter locs behind the first one. */
  company?: boolean;
  /** coil: 0 to 1. */
  progress?: number;
  /** wave: 0 is still, 1 is speaking. */
  energy?: number;
  className?: string;
};

const SPACING = 3;
const NODES = 16;
type Rope = { at: number; reach: number; scale: number; art: string; lit: number; nodes: (Point & { px: number; py: number })[] };
/** Where the locs behind sit, relative to the first. */
const BEHIND = [
  { at: -0.31, reach: 0.72, scale: 0.72, art: "loc-1", lit: 0.4 },
  { at: 0.33, reach: 0.86, scale: 0.8, art: "loc-3", lit: 0.5 },
  { at: -0.17, reach: 0.9, scale: 0.86, art: "loc-1", lit: 0.68 },
];

/**
 * The Strand: one loc, hung on a simple rope simulation. It draws only while it moves, then stops.
 * With reduced motion or data saver it is drawn once, at rest.
 */
export function Strand({ mode, thickness, anchor = 0.5, reach = 0.9, company = false, progress = 0, energy = 0, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ progress, energy, wake: () => {} });

  useEffect(() => {
    live.current.progress = progress;
    live.current.energy = energy;
    live.current.wake();
  }, [progress, energy]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const shared = live.current;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const still = Boolean(saver) || matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let frame = 0;
    let last = 0;
    let visible = true;
    let shown = still ? 1 : 0;
    let coil = still ? shared.progress : 0;
    let loud = 0;
    let phase = 0;
    let ropes: Rope[] = [];
    let pointer: Point | null = null;
    const art = new Map<string, HTMLCanvasElement>();
    let gone = false;

    const rest = (r: Pick<Rope, "at" | "reach">, i: number): Point => {
      const t = i / (NODES - 1);
      return { x: W * r.at + Math.sin(t * 3.4 + 0.5 + r.at * 5) * W * 0.022 * t, y: -20 + t * (H * r.reach + 20) };
    };

    const size = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = box.width;
      H = box.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (mode !== "hang") return;
      const first = { at: anchor, reach, scale: 1, art: "strand", lit: 1 };
      const all = company ? [...BEHIND.map((b) => ({ ...b, at: anchor + b.at, reach: reach * b.reach })), first] : [first];
      ropes = all.map((r) => ({
        ...r,
        nodes: Array.from({ length: NODES }, (_, i) => {
          const p = rest(r, i);
          const push = !still && shown === 0 ? (i / NODES) * 2.4 * r.scale : 0;
          return { ...p, px: p.x - push, py: p.y };
        }),
      }));
    };

    const simulate = (r: Rope) => {
      const rope = r.nodes;
      const gap = (H * r.reach + 20) / (NODES - 1);
      let moving = 0;
      for (let i = 1; i < NODES; i++) {
        const n = rope[i]!;
        const goal = rest(r, i);
        const vx = (n.x - n.px) * 0.975;
        const vy = (n.y - n.py) * 0.975;
        n.px = n.x;
        n.py = n.y;
        n.x += vx + (goal.x - n.x) * 0.0016;
        n.y += vy + 0.35;
        if (pointer) {
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const d = Math.hypot(dx, dy);
          const range = Math.max(90, Math.min(W, H) * 0.24);
          if (d < range) n.x += (dx >= 0 ? 1 : -1) * (1 - d / range) * 1.5;
        }
        moving = Math.max(moving, Math.abs(vx));
      }
      for (let k = 0; k < 12; k++) {
        for (let i = 1; i < NODES; i++) {
          const a = rope[i - 1]!;
          const b = rope[i]!;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          const off = (d - gap) / d;
          const share = i === 1 ? 0 : 0.5;
          a.x += dx * off * share;
          a.y += dy * off * share;
          b.x -= dx * off * (1 - share);
          b.y -= dy * off * (1 - share);
        }
      }
      return moving;
    };

    const nodes = (): Point[] => {
      if (mode === "wave") {
        return Array.from({ length: 24 }, (_, i) => {
          const t = i / 23;
          const swell = Math.sin(Math.PI * t) ** 1.4;
          const y =
            Math.sin(t * 11 - phase) * 0.62 + Math.sin(t * 19 - phase * 1.7) * 0.28 + Math.sin(t * 5 + phase * 0.6) * 0.3;
          return { x: -10 + t * (W + 20), y: H / 2 + y * swell * H * (0.03 + 0.24 * loud) };
        });
      }
      const w = thickness * Math.min(W, H);
      const max = Math.min(W, H) / 2 - w * 0.62;
      const turns = max / (w * 0.94);
      const end = Math.max(coil, 0.04) * turns * 2 * Math.PI;
      const count = Math.max(8, Math.ceil(end * 4));
      return Array.from({ length: count + 1 }, (_, i) => {
        const a = (i / count) * end;
        const r = Math.max(w * 0.1, (a / (turns * 2 * Math.PI)) * max);
        return { x: W / 2 + Math.cos(a - 1.57) * r, y: H / 2 + Math.sin(a - 1.57) * r };
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const width = thickness * Math.min(W, H);
      if (mode === "hang") {
        for (const r of ropes) {
          const picture = art.get(r.art + r.lit);
          if (!picture) continue;
          const path = smooth(r.nodes, SPACING);
          drape(ctx, picture, path.slice(0, Math.max(3, Math.ceil(path.length * shown))), width * r.scale, SPACING, true);
        }
        return;
      }
      const path = smooth(nodes(), SPACING);
      const cut = mode === "coil" ? path : path.slice(0, Math.max(2, Math.ceil(path.length * shown)));
      const picture = art.get("strand1");
      if (picture) drape(ctx, picture, mode === "wave" ? cut.toReversed() : cut, width, SPACING, mode === "coil");
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(40, now - (last || now)) / 1000;
      last = now;
      let busy = false;
      if (shown < 1) {
        shown = Math.min(1, shown + (1.02 - shown) * dt * 3.2);
        if (shown > 0.995) shown = 1;
        busy = true;
      }
      if (mode === "hang") {
        const most = ropes.reduce((m, r) => Math.max(m, simulate(r)), 0);
        busy = most > 0.012 || pointer !== null || busy;
      }
      if (mode === "coil") {
        coil += (shared.progress - coil) * Math.min(1, dt * 4.5);
        if (Math.abs(shared.progress - coil) > 0.002) busy = true;
        else coil = shared.progress;
      }
      if (mode === "wave") {
        loud += (shared.energy - loud) * Math.min(1, dt * 3);
        phase += dt * (1.2 + loud * 5);
        busy = busy || loud > 0.01 || shared.energy > 0;
      }
      draw();
      if (busy && visible) frame = requestAnimationFrame(tick);
      else last = 0;
    };

    const wake = () => {
      if (!art.has("strand1")) return;
      if (still) {
        coil = shared.progress;
        loud = shared.energy * 0.6;
        draw();
      } else if (!frame && visible) frame = requestAnimationFrame(tick);
    };
    shared.wake = wake;

    let scrolled = scrollY;
    const onScroll = () => {
      const by = scrollY - scrolled;
      scrolled = scrollY;
      if (mode !== "hang" || still) return;
      const push = Math.max(-14, Math.min(14, by)) * 0.05;
      for (const r of ropes) for (const [i, n] of r.nodes.entries()) n.px -= push * r.scale * (i / NODES);
      wake();
    };
    const onMove = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const inside = e.clientY >= box.top && e.clientY <= box.bottom;
      pointer = inside ? { x: e.clientX - box.left, y: e.clientY - box.top } : null;
      wake();
    };
    const onLeave = () => {
      pointer = null;
    };

    const resize = new ResizeObserver(() => {
      size();
      wake();
    });
    const seen = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) wake();
    });
    const load = (name: string, lit: number, file: string) => {
      const image = new Image();
      image.onload = () => {
        if (gone) return;
        art.set(name + lit, dimmed(image, lit));
        wake();
      };
      image.src = file;
    };
    const large = Math.min(canvas.clientWidth, canvas.clientHeight) * thickness * Math.min(devicePixelRatio, 2) > 150;
    load("strand", 1, large ? "/art/strand-220.webp" : "/art/strand-130.webp");
    if (company) for (const b of BEHIND) load(b.art, b.lit, `/art/${b.art}-${large ? 150 : 90}.webp`);
    size();
    resize.observe(canvas);
    seen.observe(canvas);
    if (mode === "hang" && !still) {
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("pointermove", onMove, { passive: true });
      addEventListener("pointerup", onLeave);
      document.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      gone = true;
      shared.wake = () => {};
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onLeave);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [mode, thickness, anchor, reach, company]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
