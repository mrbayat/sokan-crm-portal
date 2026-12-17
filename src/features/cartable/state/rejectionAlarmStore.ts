import { create } from 'zustand';

const STORAGE_KEY = 'sokan.rejection-alarm-seen';

type RejectionAlarmState = {
  seenKeys: Readonly<Record<string, true>>;
  acknowledge: (userId: string, dossierId: string) => void;
  reset: () => void;
};

function alarmKey(userId: string, dossierId: string): string {
  return `${userId}:${dossierId}`;
}

function readSeenKeys(): Record<string, true> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return {};
    const seen: Record<string, true> = {};
    for (const item of parsed) {
      if (typeof item === 'string' && item.length > 0) seen[item] = true;
    }
    return seen;
  } catch {
    return {};
  }
}

function writeSeenKeys(seenKeys: Readonly<Record<string, true>>): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.keys(seenKeys)));
}

export const useRejectionAlarmStore = create<RejectionAlarmState>((set) => ({
  seenKeys: readSeenKeys(),
  acknowledge: (userId, dossierId) => {
    const key = alarmKey(userId, dossierId);
    set((state) => {
      if (state.seenKeys[key]) return state;
      const seenKeys: Record<string, true> = { ...state.seenKeys, [key]: true };
      writeSeenKeys(seenKeys);
      return { seenKeys };
    });
  },
  reset: () => {
    sessionStorage.removeItem(STORAGE_KEY);
    set({ seenKeys: {} });
  },
}));

export function isRejectionAlarmSeen(
  seenKeys: Readonly<Record<string, true>>,
  userId: string,
  dossierId: string,
): boolean {
  return seenKeys[alarmKey(userId, dossierId)] === true;
}
