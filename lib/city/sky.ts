/* Leonida time. One in-game minute lasts six real seconds, so a full day takes
   144 real minutes. The clock runs off UTC, so every visitor sees the same sky. */
export const MS_PER_GAME_MINUTE = 6000;
export const DAY_MINUTES = 1440;

export const leonidaMinutes = (now = Date.now()) => (now / MS_PER_GAME_MINUTE) % DAY_MINUTES;

export const clockText = (m: number) => {
  const t = Math.floor(((m % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

type RGB = [number, number, number];
export type Sky = {
  top: RGB; horizon: RGB; sun: RGB; ambient: RGB; ground: RGB;
  night: number; /* 0 day, 1 full night */
};

const h = (s: string): RGB => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as RGB;

/* hour, zenith, horizon, sunlight, ambient, bounce, night */
const KEYS: [number, string, string, string, string, string, number][] = [
  [0, '050d1e', '10263c', '2a3c58', '182944', '0b1420', 1],
  [4.8, '081427', '1d3a50', '2a3c58', '1b2d48', '0b1420', 1],
  [6, '2c5a7e', 'f0a58c', 'ffa071', '5f6f8c', '3c4048', 0.55],
  [7.2, '3f86b4', 'f9d2ae', 'ffd0a0', '7f94a8', '54564f', 0.08],
  [10, '2f86c4', 'bfe0ea', 'fff0d8', '93abb9', '6a6a5e', 0],
  [15, '2f86c4', 'c6e3ea', 'fff0d6', '93abb9', '6a6a5e', 0],
  [17.6, '3c80b0', 'ffd49a', 'ffc27a', '8394a4', '60584c', 0],
  [19, '3a4f86', 'ff8a5c', 'ff7a48', '6a6684', '4c3c44', 0.42],
  [19.8, '22315f', 'e0627a', 'd65f62', '474a72', '2c2838', 0.82],
  [21, '0b1935', '3a3f68', '32426a', '223356', '101a2a', 1],
  [24, '050d1e', '10263c', '2a3c58', '182944', '0b1420', 1],
];
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;

export function skyAt(minutes: number): Sky {
  const hr = (((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES) / 60;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= hr) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  let t = (hr - a[0]) / (b[0] - a[0]);
  t = t * t * (3 - 2 * t);
  return {
    top: mix(h(a[1]), h(b[1]), t),
    horizon: mix(h(a[2]), h(b[2]), t),
    sun: mix(h(a[3]), h(b[3]), t),
    ambient: mix(h(a[4]), h(b[4]), t),
    ground: mix(h(a[5]), h(b[5]), t),
    night: a[6] + (b[6] - a[6]) * t,
  };
}

/** Direction towards the sun, or the moon once the sun is down. x east, y up, z south. */
export function sunDir(minutes: number): [number, number, number] {
  const hr = minutes / 60;
  const day = hr > 5.6 && hr < 20;
  const a = day ? ((hr - 5.6) / 14.4) * Math.PI : (((hr + 4) % 24) / 9.6) * Math.PI;
  const y = Math.max(0.03, Math.pow(Math.max(0, Math.sin(a)), 1.35) * 0.86);
  const x = Math.cos(a);
  const z = 0.16 + (day ? 0.42 * Math.sin(a) : 0.1);
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

export const css = (c: RGB, a = 1) => `rgba(${c.map((v) => Math.round(v * 255)).join(',')},${a})`;
