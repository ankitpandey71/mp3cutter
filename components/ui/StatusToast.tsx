interface StatusToastProps {
  message: string | null;
}

/** A small, announced "working on it" note pinned to the bottom of the screen. */
const StatusToast = ({ message }: StatusToastProps) => {
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed bottom-5 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2.5 rounded-full border border-zinc-900/10 bg-white/95 px-4 py-2.5 text-sm font-medium text-zinc-700 shadow-xl backdrop-blur dark:border-white/10 dark:bg-zinc-900/95 dark:text-zinc-200"
    >
      <span aria-hidden className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-violet-500/30 border-t-violet-500" />
      <span className="truncate">{message}</span>
    </div>
  );
};

export default StatusToast;
