'use client';

import { useEffect } from 'react';

export interface KeyboardShortcutsConfig {
  onExtend?: () => void; // E key
  onBreak?: () => void;  // B key
  onToggle?: () => void; // Space key
  onHelp?: () => void;   // ? key
}

export function useKeyboardShortcuts(config: KeyboardShortcutsConfig): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if typing in input
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') {
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'e':
          e.preventDefault();
          config.onExtend?.();
          break;
        case 'b':
          e.preventDefault();
          config.onBreak?.();
          break;
        case ' ':
          e.preventDefault();
          config.onToggle?.();
          break;
        case '?':
        case '/':
          e.preventDefault();
          config.onHelp?.();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [config]);
}
