import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { pickMascotMessage, MASCOT_STATES, type MascotStateId } from './mascotState';

interface MascotReaction {
  state: MascotStateId;
  message: string;
  nonce: number;
}

interface MascotContextValue {
  reaction: MascotReaction;
  trigger: (state: MascotStateId, customMessage?: string) => void;
  setIdle: () => void;
}

const MascotContext = createContext<MascotContextValue>({
  reaction: { state: 'idle', message: '', nonce: 0 },
  trigger: () => {},
  setIdle: () => {},
});

export function MascotProvider({ children }: { children: React.ReactNode }) {
  const [reaction, setReaction] = useState<MascotReaction>({ state: 'idle', message: '', nonce: 0 });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setIdle = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setReaction((prev) => ({ state: 'idle', message: '', nonce: prev.nonce + 1 }));
  }, []);

  const trigger = useCallback((state: MascotStateId, customMessage?: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const meta = MASCOT_STATES[state];
    const message = customMessage ?? pickMascotMessage(state);
    setReaction((prev) => ({ state, message, nonce: prev.nonce + 1 }));

    if (meta.oneShot) {
      timerRef.current = setTimeout(() => {
        setReaction((prev) => ({ state: 'idle', message: '', nonce: prev.nonce + 1 }));
        timerRef.current = null;
      }, Math.max(meta.durationMs, 1500));
    }
  }, []);

  const value = useMemo(() => ({ reaction, trigger, setIdle }), [reaction, trigger, setIdle]);
  return <MascotContext.Provider value={value}>{children}</MascotContext.Provider>;
}

export function useMascot() {
  return useContext(MascotContext);
}
