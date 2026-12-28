export const RADIUS = {
  card: 2,
  control: 2,
  badge: 2,
  track: 1,
} as const;

export const BORDER = {
  width: 2,
  thin: 1.5,
  stripe: 4,
} as const;

export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const MOTION = {
  pressMs: 70,
  barDuration: 420,
  enterDuration: 260,
  staggerStep: 42,
  spring: { damping: 18, stiffness: 280, mass: 0.9 },
  softSpring: { damping: 22, stiffness: 200, mass: 1 },
} as const;
