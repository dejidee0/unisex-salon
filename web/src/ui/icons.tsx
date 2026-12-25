/** One icon set: 24 grid, 1.5 stroke, round ends, drawn for this site. */
const base = {
  width: "1.5rem",
  height: "1.5rem",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export const ArrowIcon = () => (
  <svg {...base}><path d="M4 12c5 .6 10 .6 15.500 0M14 6.500c1.200 2.700 3 4.500 5.500 5.500-2.500 1-4.300 2.800-5.500 5.500" /></svg>
);
export const BackIcon = () => (
  <svg {...base}><path d="M20 12c-5 .6-10 .6-15.500 0M10 6.500C8.800 9.200 7 11 4.500 12c2.500 1 4.300 2.800 5.500 5.500" /></svg>
);
export const VoiceIcon = () => (
  <svg {...base}><path d="M4 10.500v3M8 7.500v9M12 4.500v15M16 8v8M20 10.500v3" /></svg>
);
export const SendIcon = () => (
  <svg {...base}><path d="M12 19.500c.6-5 .6-10 0-15M6.500 10c2.700-1.200 4.500-3 5.500-5.500 1 2.500 2.800 4.300 5.500 5.500" /></svg>
);
export const CheckIcon = () => (
  <svg {...base}><path d="M5 12.500c2 1.300 3.400 2.900 4.500 5C11.800 12.500 14.800 9 19 6" /></svg>
);
export const PauseIcon = () => (
  <svg {...base}><path d="M9 5.500c.4 4.300.4 8.700 0 13M15 5.500c.4 4.300.4 8.700 0 13" /></svg>
);
export const PlayIcon = () => (
  <svg {...base}><path d="M8 5.500c-.4 4.300-.4 8.700 0 13 4-1.700 7.500-3.800 10.500-6.500C15.500 9.300 12 7.200 8 5.500Z" /></svg>
);
export const MenuIcon = () => (
  <svg {...base}><path d="M4 8.500c5.300.6 10.700.6 16 0M4 15.500c5.300.6 10.700.6 16 0" /></svg>
);
export const CloseIcon = () => (
  <svg {...base}><path d="M6 6c3.500 4.500 7.500 8.500 12 12M18 6c-3.500 4.500-7.500 8.500-12 12" /></svg>
);
