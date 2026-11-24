"use client";

import { AlertCircle, X } from "lucide-react";

interface ToastProps {
  message: string | null;
  onClose: () => void;
}

export function Toast({ message, onClose }: ToastProps) {
  if (!message) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md w-full px-4 animate-in fade-in slide-in-from-bottom-3 duration-150">
      <div className="flex items-start gap-3 p-4 rounded-card bg-surface border border-rose-500/30 text-rose-600 dark:text-rose-400 shadow-sm">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" strokeWidth={1.5} />
        <div className="flex-1 text-sm font-medium leading-relaxed">
          {message}
        </div>
        <button
          onClick={onClose}
          type="button"
          aria-label="Dismiss error notification"
          className="p-1 rounded-card text-muted hover:text-text transition-colors duration-150"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
