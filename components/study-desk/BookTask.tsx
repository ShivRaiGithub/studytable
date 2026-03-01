'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Task } from '@/lib/types';
import { X, Pencil } from 'lucide-react';

interface BookTaskProps {
  task: Task;
  isActive: boolean;
  isCompleted: boolean;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  canEdit?: boolean;
}

export function BookTask({
  task,
  isActive,
  isCompleted,
  onClick,
  onEdit,
  onDelete,
  canEdit = false,
}: BookTaskProps) {
  return (
    <motion.div
      onClick={onClick}
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -10 }}
      transition={{ duration: 0.2 }}
      whileHover={!isCompleted ? { y: -2, boxShadow: '0 8px 16px rgba(139, 115, 85, 0.15)' } : {}}
      className={`desk-card cursor-pointer transition-opacity ${
        isCompleted ? 'opacity-50' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {isActive && (
              <motion.div
                className="w-3 h-3 rounded-full bg-secondary"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            )}
            <h3 className={`font-serif text-base font-semibold line-clamp-2 ${isActive ? 'text-primary' : 'text-foreground'}`}>
              {task.title}
            </h3>
          </div>
          <p className="text-sm text-muted-foreground mt-1.5 ml-5">
            {task.duration} min
          </p>
        </div>
        {canEdit && (
          <motion.div
            className="flex gap-1 flex-shrink-0"
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            {onEdit && (
              <motion.button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
                whileTap={{ scale: 0.95 }}
                className="p-1.5 bg-secondary text-secondary-foreground rounded hover:bg-primary hover:text-primary-foreground transition-colors"
                title="Edit task"
              >
                <Pencil className="w-3.5 h-3.5" />
              </motion.button>
            )}
            {onDelete && (
              <motion.button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                whileTap={{ scale: 0.95 }}
                className="p-1.5 bg-destructive text-destructive-foreground rounded hover:opacity-80 transition-opacity"
                title="Delete task"
              >
                <X className="w-3.5 h-3.5" />
              </motion.button>
            )}
          </motion.div>
        )}
      </div>

      {isActive && (
        <motion.div
          className="mt-3 h-1 bg-gradient-to-r from-secondary to-transparent rounded-full"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={{ transformOrigin: 'left' }}
        />
      )}
    </motion.div>
  );
}
