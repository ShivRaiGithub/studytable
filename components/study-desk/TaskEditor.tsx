'use client';

import React, { useState } from 'react';

interface TaskEditorProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (title: string, duration: number) => void;
}

export function TaskEditor({
  isOpen,
  onClose,
  onAdd,
}: TaskEditorProps) {
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('25');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onAdd(title, parseInt(duration) || 25);
      setTitle('');
      setDuration('25');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-lg shadow-lg max-w-sm w-full p-6">
        <h2 className="font-serif text-2xl font-bold text-primary mb-4">
          Add New Task
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Task Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Read Chapter 3"
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Duration (minutes)
            </label>
            <input
              type="number"
              min="1"
              max="120"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 bg-primary text-primary-foreground py-2 rounded-lg font-semibold hover:shadow-md transition-shadow"
            >
              Add Task
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-muted text-muted-foreground py-2 rounded-lg font-semibold hover:bg-border transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
