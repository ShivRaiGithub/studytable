'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Copy } from 'lucide-react';

interface ShareLinkProps {
  sessionId: string;
  baseUrl?: string;
}

export function ShareLink({ sessionId, baseUrl = typeof window !== 'undefined' ? window.location.origin : '' }: ShareLinkProps) {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${baseUrl}/${sessionId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        Share Link
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          value={shareUrl}
          readOnly
          className="flex-1 px-3 py-2 bg-muted border border-border rounded text-sm font-mono text-foreground truncate"
        />
        <motion.button
          onClick={handleCopy}
          whileTap={{ scale: 0.95 }}
          className="px-3 py-2 bg-secondary text-secondary-foreground rounded hover:bg-primary hover:text-primary-foreground transition-colors flex items-center gap-2"
        >
          <AnimatePresence mode="wait">
            {copied ? (
              <motion.div
                key="check"
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, rotate: 180 }}
                transition={{ duration: 0.2 }}
              >
                <Check className="w-4 h-4" />
              </motion.div>
            ) : (
              <motion.div
                key="copy"
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, rotate: 180 }}
                transition={{ duration: 0.2 }}
              >
                <Copy className="w-4 h-4" />
              </motion.div>
            )}
          </AnimatePresence>
          <span className="text-sm font-medium">{copied ? 'Copied!' : 'Copy'}</span>
        </motion.button>
      </div>
    </div>
  );
}
