import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import Button from './Button';

export default function ErrorState({ message, onRetry }) {
  return (
    <section role="alert" className="flex flex-col gap-4 rounded-[20px] border border-black/[0.04] bg-[var(--pastel-pink)] p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
        <div>
          <h2 className="text-sm font-bold text-rose-900">We could not load this page</h2>
          <p className="mt-1 text-sm text-rose-700">{message}</p>
        </div>
      </div>
      <Button
        onClick={onRetry}
        variant="ghost"
        className="self-start bg-[var(--surface)] text-[#A63D50] hover:bg-[var(--surface)]/80 sm:self-auto"
      >
        <RotateCcw className="h-4 w-4" />
        Try again
      </Button>
    </section>
  );
}
