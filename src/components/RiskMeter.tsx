import type { Verdict } from '../types';

interface RiskMeterProps {
  score: number;
  verdict: Verdict;
}

export function getVerdictStyle(verdict: Verdict) {
  if (verdict === 'High Risk') {
    return {
      stroke: '#dc2626',
      trackText: 'text-red-700 dark:text-red-400',
      badge:
        'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900',
      label: 'High Risk',
    };
  }
  if (verdict === 'Suspicious') {
    return {
      stroke: '#d97706',
      trackText: 'text-amber-700 dark:text-amber-400',
      badge:
        'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900',
      label: 'Suspicious',
    };
  }
  return {
    stroke: '#16a34a',
    trackText: 'text-emerald-700 dark:text-emerald-400',
    badge:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900',
    label: 'Likely Safe',
  };
}

/**
 * Semi-circular SVG Risk Meter (0-100) with crisp tabular numerals and verdict pairing.
 */
export function RiskMeter({ score, verdict }: RiskMeterProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const style = getVerdictStyle(verdict);

  const radius = 82;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      className="flex flex-col items-center"
      role="meter"
      aria-label={`Estimated scam risk score ${clamped} out of 100, ${verdict}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
    >
      <svg
        viewBox="0 0 210 120"
        className="w-full max-w-[230px] overflow-visible"
        aria-hidden="true"
      >
        {/* Background track */}
        <path
          d="M 23 102 A 82 82 0 0 1 187 102"
          fill="none"
          stroke="currentColor"
          strokeWidth="16"
          strokeLinecap="round"
          className="text-slate-200 dark:text-slate-800"
        />
        {/* Active risk arc */}
        <path
          d="M 23 102 A 82 82 0 0 1 187 102"
          fill="none"
          stroke={style.stroke}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
        {/* Center score */}
        <text
          x="105"
          y="88"
          textAnchor="middle"
          className="fill-slate-900 font-mono text-[42px] font-semibold tabular-nums dark:fill-slate-50"
        >
          {clamped}
        </text>
        <text
          x="105"
          y="108"
          textAnchor="middle"
          className="fill-slate-500 text-[12px] font-medium dark:fill-slate-400"
        >
          Risk score / 100
        </text>
      </svg>

      <div className="mt-1 flex w-full max-w-[200px] items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <span>0 Low</span>
        <span>50</span>
        <span>100 High</span>
      </div>
    </div>
  );
}
