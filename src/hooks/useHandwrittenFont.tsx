"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  applyHandwrittenFontToDocument,
  DEFAULT_HANDWRITTEN_FONT_ID,
  HANDWRITTEN_FONT_MAP,
  HANDWRITTEN_FONT_STORAGE_KEY,
  HandwrittenFontId,
  HandwrittenFontOption,
  isHandwrittenFontId,
  loadSavedHandwrittenFont,
  saveHandwrittenFont,
} from "@/lib/handwrittenFonts";

interface HandwrittenFontContextValue {
  fontId: HandwrittenFontId;
  fontOption: HandwrittenFontOption;
  setFontId: (next: HandwrittenFontId) => void;
  resetFont: () => void;
}

const HandwrittenFontContext = createContext<HandwrittenFontContextValue>({
  fontId: DEFAULT_HANDWRITTEN_FONT_ID,
  fontOption: HANDWRITTEN_FONT_MAP[DEFAULT_HANDWRITTEN_FONT_ID],
  setFontId: () => {},
  resetFont: () => {},
});

export function HandwrittenFontProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [fontId, setFontIdState] = useState<HandwrittenFontId>(
    DEFAULT_HANDWRITTEN_FONT_ID
  );

  // Hydrate persisted choice on mount and apply to <html>
  useEffect(() => {
    const saved = loadSavedHandwrittenFont();
    setFontIdState(saved);
    applyHandwrittenFontToDocument(saved);
  }, []);

  // Keep multiple browser tabs in sync
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== HANDWRITTEN_FONT_STORAGE_KEY) return;
      const next = isHandwrittenFontId(event.newValue)
        ? event.newValue
        : DEFAULT_HANDWRITTEN_FONT_ID;
      setFontIdState(next);
      applyHandwrittenFontToDocument(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setFontId = useCallback((next: HandwrittenFontId) => {
    setFontIdState(next);
    saveHandwrittenFont(next);
    applyHandwrittenFontToDocument(next);
  }, []);

  const resetFont = useCallback(() => {
    setFontId(DEFAULT_HANDWRITTEN_FONT_ID);
  }, [setFontId]);

  const value = useMemo<HandwrittenFontContextValue>(
    () => ({
      fontId,
      fontOption: HANDWRITTEN_FONT_MAP[fontId],
      setFontId,
      resetFont,
    }),
    [fontId, setFontId, resetFont]
  );

  return (
    <HandwrittenFontContext.Provider value={value}>
      {children}
    </HandwrittenFontContext.Provider>
  );
}

export function useHandwrittenFont(): HandwrittenFontContextValue {
  return useContext(HandwrittenFontContext);
}
