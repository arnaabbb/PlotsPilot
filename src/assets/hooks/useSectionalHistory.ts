import { useState, useCallback, useEffect } from "react";

export interface HistorySnapshot<T> {
  past: T[];
  present: T;
  future: T[];
}

export function useSectionalHistory<T>(initialValue: T, isActive: boolean = true) {
  const [history, setHistory] = useState<HistorySnapshot<T>>({
    past: [],
    present: initialValue,
    future: [],
  });

  const reset = useCallback((newValue: T) => {
    setHistory({
      past: [],
      present: newValue,
      future: [],
    });
  }, []);

  const setWithHistory = useCallback((nextVal: T | ((prev: T) => T)) => {
    setHistory((curr) => {
      const resolved = typeof nextVal === "function" ? (nextVal as (prev: T) => T)(curr.present) : nextVal;
      // Prevent redundant history entries
      if (resolved === curr.present) return curr;

      return {
        past: [...curr.past.slice(-29), curr.present],
        present: resolved,
        future: [],
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((curr) => {
      if (curr.past.length === 0) return curr;
      const previous = curr.past[curr.past.length - 1];
      const newPast = curr.past.slice(0, curr.past.length - 1);
      return {
        past: newPast,
        present: previous,
        future: [curr.present, ...curr.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((curr) => {
      if (curr.future.length === 0) return curr;
      const next = curr.future[0];
      const newFuture = curr.future.slice(1);
      return {
        past: [...curr.past, curr.present],
        present: next,
        future: newFuture,
      };
    });
  }, []);

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  // Keyboard shortcut listener scoped only when this active section is visible
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA") &&
        target.getAttribute("data-allow-undo-shortcut") !== "true"
      ) {
        return;
      }

      const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      if (modifier && e.key.toLowerCase() === "z") {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      } else if (modifier && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isActive, undo, redo]);

  return {
    state: history.present,
    setState: setWithHistory,
    undo,
    redo,
    canUndo,
    canRedo,
    reset,
  };
}