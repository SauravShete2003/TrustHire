interface FooterProps {
  onOpenLearn: () => void;
}

export function Footer({ onOpenLearn }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-slate-400">
        <p>Your text is sent only for analysis. Nothing is stored on a server.</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span>
            Report job scams in India at{' '}
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-teal-700 underline decoration-teal-700/30 underline-offset-2 hover:text-teal-800 dark:text-teal-400 dark:decoration-teal-400/30 dark:hover:text-teal-300"
            >
              cybercrime.gov.in
            </a>
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
            Helpline 1930
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <button
            type="button"
            onClick={onOpenLearn}
            className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-slate-900 dark:text-slate-300 dark:decoration-slate-700 dark:hover:text-white"
          >
            Safety guides
          </button>
        </div>
      </div>
    </footer>
  );
}
