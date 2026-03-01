'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, X } from 'lucide-react';

interface KeyboardShortcutsHelpProps {
  isOwner?: boolean;
}

export function KeyboardShortcutsHelp({ isOwner = false }: KeyboardShortcutsHelpProps) {
  const [isOpen, setIsOpen] = useState(false);

  const shortcuts = [
    { key: 'Space', action: 'Start / Pause timer', owner: true },
    { key: 'E', action: 'Extend by 5 minutes', owner: true },
    { key: 'B', action: 'Take 5-minute break', owner: true },
    { key: '?', action: 'Toggle this help menu', owner: false },
  ];

  return (
    <>
      {/* Help button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-4 right-4 p-3 bg-primary text-primary-foreground rounded-full shadow-lg hover:shadow-xl transition-shadow"
        title="Keyboard shortcuts"
        aria-label="Help"
      >
        <HelpCircle className="w-5 h-5" />
      </motion.button>

      {/* Help panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-40 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              className="bg-card rounded-lg shadow-xl max-w-md w-full p-6 border border-border max-h-96 overflow-y-auto"
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-xl font-bold text-primary">
                  Keyboard Shortcuts
                </h2>
                <motion.button
                  onClick={() => setIsOpen(false)}
                  whileTap={{ scale: 0.95 }}
                  className="p-1 hover:bg-muted rounded transition-colors"
                >
                  <X className="w-5 h-5 text-foreground" />
                </motion.button>
              </div>

              <div className="space-y-3">
                {shortcuts
                  .filter((s) => !s.owner || isOwner)
                  .map((shortcut, idx) => (
                    <motion.div
                      key={shortcut.key}
                      className="flex items-center gap-3"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <kbd className="px-2 py-1 bg-muted rounded border border-border font-mono text-sm font-semibold text-foreground min-w-12 text-center">
                        {shortcut.key}
                      </kbd>
                      <span className="text-sm text-muted-foreground">
                        {shortcut.action}
                      </span>
                    </motion.div>
                  ))}
              </div>

              <motion.div
                className="mt-4 p-3 bg-muted rounded text-xs text-muted-foreground"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {isOwner
                  ? 'You can control the session with these shortcuts while the app is in focus.'
                  : 'Observers cannot modify the session. Ask the owner to manage the timer.'}
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
