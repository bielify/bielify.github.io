import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Lang, NavSection } from '../types/bielify';
import {
  BIELIFY_TIPS,
  TIPS_BY_ID,
  TipDefinition,
  TipId,
  TipInvalidationReason,
  TipLiveContext,
} from './tips';

const STORAGE_KEY = 'bielify_tipkit_datastore_v1';

interface InvalidatedEntry {
  reason: TipInvalidationReason;
  at: string;
}

interface TipKitDatastore {
  events: Record<string, number>;
  invalidated: Partial<Record<TipId, InvalidatedEntry>>;
  displayCounts: Partial<Record<TipId, number>>;
  snoozedUntil: Record<string, number>;
}

const EMPTY_STORE: TipKitDatastore = {
  events: {},
  invalidated: {},
  displayCounts: {},
  snoozedUntil: {},
};

function loadDatastore(): TipKitDatastore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STORE;
    const parsed = JSON.parse(raw) as Partial<TipKitDatastore>;
    return {
      events: parsed.events && typeof parsed.events === 'object' ? parsed.events : {},
      invalidated:
        parsed.invalidated && typeof parsed.invalidated === 'object'
          ? parsed.invalidated
          : {},
      displayCounts:
        parsed.displayCounts && typeof parsed.displayCounts === 'object'
          ? parsed.displayCounts
          : {},
      snoozedUntil:
        parsed.snoozedUntil && typeof parsed.snoozedUntil === 'object'
          ? parsed.snoozedUntil
          : {},
    };
  } catch {
    return EMPTY_STORE;
  }
}

function saveDatastore(store: TipKitDatastore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore private browsing / quota errors
  }
}

export interface TipKitContextValue {
  /** Controls onboarding inline tips (#03) and hover details (#02). */
  enabled: boolean;
  /** Controls urgent operational friction nudges (#07) independently of onboarding tips. */
  alertsEnabled: boolean;
  lang: Lang;
  liveContext: TipLiveContext;
  /** Record a behavioral event (e.g., visiting a section or completing an action). */
  donateEvent: (eventName: string) => void;
  /** Permanently retire a tip because the user learned the action or dismissed it. */
  invalidateTip: (id: TipId, reason: TipInvalidationReason) => void;
  /** Snooze a friction nudge (e.g., overdue part alert) for N hours so red borders never nag. */
  snoozeNudge: (key: string, hours?: number) => void;
  /** Check whether a friction nudge key is currently snoozed. */
  isNudgeSnoozed: (key: string) => boolean;
  /** Clear all active urgent-alert snoozes without resetting onboarding tip progress. */
  clearSnoozes: () => void;
  /** Reset onboarding tip invalidations & counters without clearing alert snoozes. */
  resetTips: () => void;
  /** Reset all tip invalidations, snoozes & counters (like TipKit.resetDatastore()). */
  resetDatastore: () => void;
  /** Record that a tip was presented in this session (max once per session per tip). */
  markDisplayed: (id: TipId) => void;
  /** Returns true iff this tip is the single active eligible tip for its section right now. */
  shouldShowTip: (id: TipId) => boolean;
  /** Retrieve a tip definition by ID. */
  getTip: (id: TipId) => TipDefinition;
  /** Stats for Settings UI. */
  stats: {
    total: number;
    learnedOrDismissed: number;
    remaining: number;
    activeSnoozes: number;
  };
}

export type TipKitHandle = Pick<
  TipKitContextValue,
  'donateEvent' | 'invalidateTip' | 'resetDatastore'
>;

const TipKitContext = createContext<TipKitContextValue | null>(null);

export const TipKitProvider: React.FC<{
  enabled: boolean;
  alertsEnabled?: boolean;
  lang: Lang;
  liveContext: TipLiveContext;
  activeSection?: NavSection;
  apiRef?: React.MutableRefObject<TipKitHandle | null>;
  children: React.ReactNode;
}> = ({ enabled, alertsEnabled = true, lang, liveContext, activeSection, apiRef, children }) => {
  const [store, setStore] = useState<TipKitDatastore>(loadDatastore);
  // Ensure displayCount increments at most once per page session per tip
  const shownThisSessionRef = useRef<Set<TipId>>(new Set());

  useEffect(() => {
    saveDatastore(store);
  }, [store]);

  const donateEvent = useCallback((eventName: string) => {
    setStore((prev) => ({
      ...prev,
      events: {
        ...prev.events,
        [eventName]: (prev.events[eventName] ?? 0) + 1,
      },
    }));
  }, []);

  const invalidateTip = useCallback((id: TipId, reason: TipInvalidationReason) => {
    setStore((prev) => {
      if (prev.invalidated[id]) return prev;
      return {
        ...prev,
        invalidated: {
          ...prev.invalidated,
          [id]: { reason, at: new Date().toISOString() },
        },
      };
    });
  }, []);

  const snoozeNudge = useCallback((key: string, hours = 48) => {
    const until = Date.now() + hours * 60 * 60 * 1000;
    setStore((prev) => ({
      ...prev,
      snoozedUntil: {
        ...prev.snoozedUntil,
        [key]: until,
      },
    }));
  }, []);

  const isNudgeSnoozed = useCallback(
    (key: string) => {
      const until = store.snoozedUntil[key];
      return typeof until === 'number' && until > Date.now();
    },
    [store.snoozedUntil]
  );

  const clearSnoozes = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      snoozedUntil: {},
    }));
  }, []);

  const resetTips = useCallback(() => {
    shownThisSessionRef.current.clear();
    setStore((prev) => ({
      ...EMPTY_STORE,
      snoozedUntil: prev.snoozedUntil,
    }));
  }, []);

  const resetDatastore = useCallback(() => {
    shownThisSessionRef.current.clear();
    setStore(EMPTY_STORE);
  }, []);

  const markDisplayed = useCallback((id: TipId) => {
    if (shownThisSessionRef.current.has(id)) return;
    shownThisSessionRef.current.add(id);
    const def = TIPS_BY_ID[id];
    setStore((prev) => {
      if (prev.invalidated[id]) return prev;
      const nextCount = (prev.displayCounts[id] ?? 0) + 1;
      const exceeded =
        typeof def.maxDisplayCount === 'number' && nextCount > def.maxDisplayCount;
      return {
        ...prev,
        displayCounts: {
          ...prev.displayCounts,
          [id]: nextCount,
        },
        invalidated: exceeded
          ? {
              ...prev.invalidated,
              [id]: { reason: 'displayCountExceeded', at: new Date().toISOString() },
            }
          : prev.invalidated,
      };
    });
  }, []);

  // Compute the single winning eligible tip per section so the UI stays calm (max 1 tip per view).
  const activeTipBySection = useMemo(() => {
    const result: Partial<Record<NavSection, TipId>> = {};
    if (!enabled) return result;

    const isInvalidated = (id: TipId) => Boolean(store.invalidated[id]);
    const ruleCtx = {
      events: store.events,
      isInvalidated,
      live: liveContext,
    };

    const sorted = [...BIELIFY_TIPS].sort((a, b) => a.priority - b.priority);
    for (const tip of sorted) {
      if (result[tip.section]) continue;
      if (isInvalidated(tip.id)) continue;
      if (tip.isEligible(ruleCtx)) {
        result[tip.section] = tip.id;
      }
    }
    return result;
  }, [enabled, store.events, store.invalidated, liveContext]);

  const shouldShowTip = useCallback(
    (id: TipId) => {
      if (!enabled) return false;
      const tip = TIPS_BY_ID[id];
      if (!tip) return false;
      return activeTipBySection[tip.section] === id;
    },
    [enabled, activeTipBySection]
  );

  const getTip = useCallback((id: TipId) => TIPS_BY_ID[id], []);

  const stats = useMemo(() => {
    const total = BIELIFY_TIPS.length;
    const learnedOrDismissed = BIELIFY_TIPS.filter((t) => Boolean(store.invalidated[t.id])).length;
    const now = Date.now();
    const activeSnoozes = Object.values(store.snoozedUntil).filter((until) => until > now).length;
    return {
      total,
      learnedOrDismissed,
      activeSnoozes,
      remaining: Math.max(0, total - learnedOrDismissed),
    };
  }, [store.invalidated, store.snoozedUntil]);

  const value = useMemo<TipKitContextValue>(
    () => ({
      enabled,
      alertsEnabled,
      lang,
      liveContext,
      donateEvent,
      invalidateTip,
      snoozeNudge,
      isNudgeSnoozed,
      clearSnoozes,
      resetTips,
      resetDatastore,
      markDisplayed,
      shouldShowTip,
      getTip,
      stats,
    }),
    [
      enabled,
      alertsEnabled,
      lang,
      liveContext,
      donateEvent,
      invalidateTip,
      snoozeNudge,
      isNudgeSnoozed,
      clearSnoozes,
      resetTips,
      resetDatastore,
      markDisplayed,
      shouldShowTip,
      getTip,
      stats,
    ]
  );

  useEffect(() => {
    if (!activeSection) return;
    donateEvent(`section.visit.${activeSection}`);
  }, [activeSection, donateEvent]);

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = { donateEvent, invalidateTip, resetDatastore };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, donateEvent, invalidateTip, resetDatastore]);

  return <TipKitContext.Provider value={value}>{children}</TipKitContext.Provider>;
};

export function useTipKit(): TipKitContextValue {
  const ctx = useContext(TipKitContext);
  if (!ctx) {
    throw new Error('useTipKit must be used inside <TipKitProvider>');
  }
  return ctx;
}

/** Safe optional hook for views that may be rendered in isolation. */
export function useOptionalTipKit(): TipKitContextValue | null {
  return useContext(TipKitContext);
}
