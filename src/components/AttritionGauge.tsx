import React, { useEffect, useState } from 'react';
import { AnalyticsResult, formatPct } from '../utils/analytics';
import { AnimatedNumber } from './AnimatedNumber';

interface AttritionGaugeProps {
  analytics: AnalyticsResult;
}

export const AttritionGauge: React.FC<AttritionGaugeProps> = ({ analytics }) => {
  const rate = Math.max(0, Math.min(100, analytics.overallAttritionRate));
  const retainedRate = analytics.totalHeadcount > 0 ? 100 - rate : 0;

  const size = 188;
  const strokeWidth = 14;
  const center = size / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (rate / 100) * circumference;

  const [offset, setOffset] = useState<number>(circumference);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setOffset(targetOffset);
    });
    return () => cancelAnimationFrame(id);
  }, [targetOffset]);

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-[#14173A] to-[#10122E] border border-violet-300/25 rounded-3xl p-6 flex flex-col items-center justify-between h-full shadow-lg">
      {/* Subtle Celestial Star Sparkles */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute -top-2 -right-2 w-24 h-24 opacity-40"
      >
        <path
          d="M84 18L85.8 23.2L91 25L85.8 26.8L84 32L82.2 26.8L77 25L82.2 23.2L84 18Z"
          fill="#DDD6FE"
        />
        <circle cx="42" cy="24" r="1.5" fill="#C4B5FD" />
      </svg>

      <div className="w-full flex items-center justify-between text-xs relative z-10">
        <span className="font-medium text-violet-100">Attrition Rate Gauge</span>
        <span className="text-cyan-300 font-medium tabular-nums">
          {analytics.totalExits.toLocaleString()} / {analytics.totalHeadcount.toLocaleString()}
        </span>
      </div>

      {/* Circular Radial Progress Ring */}
      <div className="relative my-5 flex items-center justify-center z-10">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Attrition rate gauge showing ${formatPct(rate)}`}
        >
          <defs>
            <linearGradient id="attritionGaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#C4B5FD" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
          {/* Background Track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(196, 181, 253, 0.16)"
            strokeWidth={strokeWidth}
          />
          {/* Animated Progress Arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="url(#attritionGaugeGradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="gauge-ring-transition"
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-medium text-violet-200/80">Attrition Rate</span>
          <span className="mt-0.5 text-3xl font-semibold text-white tracking-tight">
            <AnimatedNumber value={rate} decimals={2} suffix="%" />
          </span>
          <span className="mt-1 text-[11px] text-cyan-300 tabular-nums">
            {formatPct(retainedRate)} retained
          </span>
        </div>
      </div>

      {/* Bottom Split Readout */}
      <div className="w-full pt-4 border-t border-violet-300/15 grid grid-cols-2 gap-3 text-xs relative z-10">
        <div>
          <span className="text-violet-200/75">Voluntary Exits</span>
          <p className="mt-0.5 font-semibold text-cyan-300 tabular-figures">
            {analytics.voluntaryExits.toLocaleString()} ({formatPct(analytics.voluntaryShare)})
          </p>
        </div>
        <div className="text-right">
          <span className="text-violet-200/75">Involuntary Exits</span>
          <p className="mt-0.5 font-semibold text-violet-300 tabular-figures">
            {analytics.involuntaryExits.toLocaleString()} ({formatPct(analytics.involuntaryShare)})
          </p>
        </div>
      </div>
    </div>
  );
};
