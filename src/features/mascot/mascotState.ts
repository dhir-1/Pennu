export type MascotStateId =
  | 'idle'
  | 'greeting'
  | 'saved'
  | 'income'
  | 'happy'
  | 'thoughtful'
  | 'concerned'
  | 'celebrate'
  | 'reminder'
  | 'thinking'
  | 'confused';

export interface MascotStateMeta {
  id: MascotStateId;
  row: number;
  durationMs: number;
  oneShot: boolean;
}

// Matches row order & durations in assets/mascot/pennu-penguin-atlas.png (24 frames/row, 108x108 px cells)
export const MASCOT_FRAMES_PER_ROW = 24;
export const MASCOT_CELL_PX = 108;
export const MASCOT_ROWS = 11;

export const MASCOT_STATES: Record<MascotStateId, MascotStateMeta> = {
  idle:       { id: 'idle',       row: 0,  durationMs: 4400, oneShot: false },
  greeting:   { id: 'greeting',   row: 1,  durationMs: 1500, oneShot: true },
  saved:      { id: 'saved',      row: 2,  durationMs: 1300, oneShot: true },
  income:     { id: 'income',     row: 3,  durationMs: 1600, oneShot: true },
  happy:      { id: 'happy',      row: 4,  durationMs: 1500, oneShot: true },
  thoughtful: { id: 'thoughtful', row: 5,  durationMs: 1800, oneShot: true },
  concerned:  { id: 'concerned',  row: 6,  durationMs: 1800, oneShot: true },
  celebrate:  { id: 'celebrate',  row: 7,  durationMs: 1800, oneShot: true },
  reminder:   { id: 'reminder',   row: 8,  durationMs: 1400, oneShot: true },
  thinking:   { id: 'thinking',   row: 9,  durationMs: 1600, oneShot: true },
  confused:   { id: 'confused',   row: 10, durationMs: 1500, oneShot: true },
};

// Friendly, calm, non-shaming rotating message pools (100% deterministic & offline)
export const MASCOT_MESSAGES: Record<MascotStateId, string[]> = {
  idle: [''],
  greeting: [
    'Hey! Ready for today?',
    'Good to see you!',
    'Calm day ahead.',
    'Tap anytime to say hi.',
  ],
  saved: [
    'Nice, I saved that!',
    'Tucked safely away.',
    'Got it logged!',
    'All saved for you.',
  ],
  income: [
    'Income added! Nice update.',
    'Yay, money came in!',
    'Good boost to your month!',
  ],
  happy: [
    'Comfortably under limit!',
    'Nice and steady today.',
    'Smooth sailing so far.',
  ],
  thoughtful: [
    "Getting close to today's limit.",
    'Heads up — nearing your limit.',
    'Almost at your cap for today.',
  ],
  concerned: [
    "Limit reached — let's take a look.",
    'Over your set limit. No stress, just review.',
    'A quick check on spending might help.',
  ],
  celebrate: [
    'Goal completed! Amazing!',
    'You reached your goal!',
    'Big milestone — nicely done!',
  ],
  reminder: [
    'Saved to your calendar!',
    "I'll remind you on time.",
    'A new memory for the calendar!',
  ],
  thinking: [
    'Checking your numbers...',
    'Updating your view...',
  ],
  confused: [
    "Couldn't save that. Try again?",
    'Hmm, something went wrong.',
    "Let's double-check that entry.",
  ],
};

let lastMessageIdx: Partial<Record<MascotStateId, number>> = {};

export function pickMascotMessage(state: MascotStateId): string {
  const pool = MASCOT_MESSAGES[state];
  if (!pool || pool.length === 0) return '';
  if (pool.length === 1) return pool[0];
  const prev = lastMessageIdx[state] ?? -1;
  const next = (prev + 1) % pool.length;
  lastMessageIdx[state] = next;
  return pool[next];
}

// Playful non-repeating reaction pool when the user taps the penguin directly
export const TAP_REACTION_POOL: MascotStateId[] = [
  'greeting',
  'happy',
  'celebrate',
  'income',
  'saved',
  'reminder',
  'thinking',
  'thoughtful',
  'confused',
];

const TAP_MESSAGES: Partial<Record<MascotStateId, string[]>> = {
  greeting: ['Hey! Ready for today?', 'High flipper!', 'Oh hi there!'],
  happy: ['Waddle waddle!', 'Smooth day so far.', 'Good vibes today!'],
  celebrate: ['Woohoo! Little dance!', 'Party time!', 'Yay, tap dance!'],
  income: ['Feeling lucky today!', 'Ooh, a cheerful hop!', 'Nice energy!'],
  saved: ['All tucked & tidy!', 'Neat as a pin.', 'Got your back!'],
  reminder: ['Sparkle check!', "Don't forget a break.", 'Peek-a-boo!'],
  thinking: ['Hmm... fish or tea?', 'Checking the vibe...', 'Wait, what?'],
  thoughtful: ['Taking it easy today?', 'Deep penguin thoughts.', 'Calm & steady.'],
  confused: ['Boop! That tickles!', 'Whoah, surprise tap!', 'Flipper confused!'],
};

const lastTapMsgIdx: Partial<Record<MascotStateId, number>> = {};

export function pickRandomTapReaction(prevState?: MascotStateId): {
  state: MascotStateId;
  message: string;
} {
  const candidates = prevState
    ? TAP_REACTION_POOL.filter((s) => s !== prevState)
    : TAP_REACTION_POOL;
  const state = candidates[Math.floor(Math.random() * candidates.length)] ?? 'happy';
  const pool = TAP_MESSAGES[state] ?? MASCOT_MESSAGES[state];
  const prev = lastTapMsgIdx[state] ?? -1;
  const next = (prev + 1) % pool.length;
  lastTapMsgIdx[state] = next;
  return { state, message: pool[next] };
}
