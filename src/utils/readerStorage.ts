export interface ReaderNote {
  id: string;
  page: number;
  text: string;
  createdAt: string;
}

interface ReaderState {
  notes: ReaderNote[];
}

const storageKey = (materialId: string) => `cead:reader:${materialId}`;

const isBrowser =
  typeof window !== "undefined" &&
  typeof window.localStorage !== "undefined";

const safeParse = <T>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const createId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `note-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const readState = (materialId: string): ReaderState => {
  if (!isBrowser) return { notes: [] };
  return safeParse<ReaderState>(localStorage.getItem(storageKey(materialId)), {
    notes: [],
  });
};

const writeState = (materialId: string, state: ReaderState) => {
  if (!isBrowser) return;
  localStorage.setItem(storageKey(materialId), JSON.stringify(state));
};

export const readReaderNotes = (materialId: string): ReaderNote[] => {
  return readState(materialId).notes ?? [];
};

export const addReaderNote = (materialId: string, page: number, text: string): ReaderNote[] => {
  const state = readState(materialId);
  const note: ReaderNote = {
    id: createId(),
    page,
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };
  const notes = [note, ...state.notes].slice(0, 200);
  writeState(materialId, { ...state, notes });
  return notes;
};

export const removeReaderNote = (materialId: string, id: string): ReaderNote[] => {
  const state = readState(materialId);
  const notes = state.notes.filter((note) => note.id !== id);
  writeState(materialId, { ...state, notes });
  return notes;
};
