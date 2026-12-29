import { ExternalLink, PhoneCall } from 'lucide-react';
import { useState } from 'react';
import { LEARN_GUIDES } from '../data/learnGuides';

export function Learn() {
  const [activeGuideId, setActiveGuideId] = useState(LEARN_GUIDES[0].id);
  const activeGuide =
    LEARN_GUIDES.find((g) => g.id === activeGuideId) ?? LEARN_GUIDES[0];

  return (
    <div className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1
          className="text-3xl font-bold tracking-[-0.015em] text-slate-900 dark:text-slate-50"
          style={{ textWrap: 'balance' }}
        >
          Job safety guides for India
        </h1>
        <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
          Practical checklists to verify employers, spot fake offers quickly, and respond if you encounter a scammer.
        </p>
      </div>

      {/* India cybercrime reporting callout */}
      <div className="flex flex-col gap-4 rounded-xl border border-teal-200 bg-teal-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-teal-900/80 dark:bg-teal-950/40">
        <div className="flex items-start gap-3">
          <PhoneCall
            className="mt-0.5 h-5 w-5 shrink-0 text-teal-800 dark:text-teal-400"
            aria-hidden="true"
          />
          <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            In India, scam cases can be reported at{' '}
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-teal-800 underline decoration-teal-700/40 underline-offset-2 hover:text-teal-950 dark:text-teal-300 dark:hover:text-teal-200"
            >
              cybercrime.gov.in
            </a>{' '}
            and the national helpline{' '}
            <span className="font-mono font-semibold tabular-nums">1930</span>.
          </p>
        </div>
        <a
          href="https://cybercrime.gov.in"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          Open cybercrime.gov.in
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Guide switcher */}
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div
          role="tablist"
          aria-label="Safety guides"
          className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {LEARN_GUIDES.map((guide) => {
            const isSelected = guide.id === activeGuide.id;
            return (
              <button
                key={guide.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveGuideId(guide.id)}
                className={`shrink-0 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors lg:w-full ${
                  isSelected
                    ? 'border-teal-200 bg-teal-50 text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {guide.title}
              </button>
            );
          })}
        </div>

        <article
          role="tabpanel"
          className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {activeGuide.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {activeGuide.subtitle}
          </p>

          <ul className="mt-6 divide-y divide-slate-100 dark:divide-slate-800/80">
            {activeGuide.items.map((item) => (
              <li key={item.heading} className="py-4 first:pt-0 last:pb-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.heading}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.detail}
                </p>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </div>
  );
}
