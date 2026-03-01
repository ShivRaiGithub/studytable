'use client';

import React, { useState } from 'react';

interface CreateSessionFormProps {
  onSessionCreated: (sessionId: string) => void;
}

export function CreateSessionForm({ onSessionCreated }: CreateSessionFormProps) {
  const [sessionId, setSessionId] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const handleCreateSession = () => {
    // Generate 12-digit session ID
    const newSessionId = Math.random().toString().substring(2, 14).padEnd(12, '0');
    onSessionCreated(newSessionId);
  };

  const handleJoinSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (sessionId.trim().length === 12) {
      onSessionCreated(sessionId);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="font-serif text-4xl font-bold text-primary mb-2">
          StudyTable
        </h1>
        <p className="text-muted-foreground">
          Synchronized focus sessions for collaborative study
        </p>
      </div>

      <div className="space-y-4">
        {!isJoining ? (
          <>
            <button
              onClick={handleCreateSession}
              className="w-full bg-primary text-primary-foreground font-serif py-3 rounded-lg font-semibold hover:shadow-lg transition-shadow text-lg"
            >
              Create Session
            </button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-background text-muted-foreground">
                  or
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsJoining(true)}
              className="w-full bg-secondary text-secondary-foreground font-serif py-3 rounded-lg font-semibold hover:shadow-lg transition-shadow text-lg"
            >
              Join Session
            </button>
          </>
        ) : (
          <>
            <form onSubmit={handleJoinSession} className="space-y-3">
              <input
                type="text"
                placeholder="Enter 12-digit session ID"
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value.toUpperCase())}
                maxLength={12}
                className="w-full px-4 py-3 border border-border rounded-lg bg-card text-card-foreground font-mono text-center tracking-wider text-lg"
              />
              <button
                type="submit"
                disabled={sessionId.length !== 12}
                className="w-full bg-accent text-accent-foreground font-serif py-3 rounded-lg font-semibold hover:shadow-lg transition-shadow disabled:opacity-50 text-lg"
              >
                Join
              </button>
            </form>
            <button
              onClick={() => {
                setIsJoining(false);
                setSessionId('');
              }}
              className="w-full bg-muted text-muted-foreground py-2 rounded-lg hover:bg-border transition-colors"
            >
              Back
            </button>
          </>
        )}
      </div>

      <div className="bg-muted p-4 rounded-lg space-y-2 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">How it works:</p>
        <ul className="space-y-1 list-disc list-inside">
          <li>Create a new session to start studying</li>
          <li>Share the session ID with others</li>
          <li>All timers sync in real-time</li>
          <li>Sessions auto-expire after 15 minutes of inactivity</li>
        </ul>
      </div>
    </div>
  );
}
