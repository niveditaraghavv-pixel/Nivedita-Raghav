import React from 'react';
import { Activity, Clock, UserMinus, Users } from 'lucide-react';
import { AnalyticsResult, formatPct } from '../utils/analytics';
import { AnimatedNumber } from './AnimatedNumber';

interface KpiCardsProps {
  analytics: AnalyticsResult;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ analytics }) => {
  const primaryCards = [
    {
      label: 'Total Employees',
      value: analytics.totalHeadcount,
      decimals: 0,
      suffix: '',
      localeFormat: true,
      caption: `${analytics.totalStayed.toLocaleString()} retained in active cohort`,
      icon: Users,
      accentClass: 'text-slate-950',
      iconColor: 'text-slate-600',
    },
    {
      label: 'Employee Exits',
      value: analytics.totalExits,
      decimals: 0,
      suffix: '',
      localeFormat: true,
      caption: `${analytics.voluntaryExits.toLocaleString()} voluntary · ${analytics.involuntaryExits.toLocaleString()} involuntary`,
      icon: UserMinus,
      accentClass: 'text-cyan-800',
      iconColor: 'text-cyan-700',
    },
    {
      label: 'Attrition Rate',
      value: analytics.overallAttritionRate,
      decimals: 2,
      suffix: '%',
      localeFormat: false,
      caption: `${analytics.totalExits.toLocaleString()} exits of ${analytics.totalHeadcount.toLocaleString()} employees`,
      icon: Activity,
      accentClass: 'text-violet-700',
      iconColor: 'text-violet-600',
    },
    {
      label: 'Average Tenure of Leavers',
      value: analytics.avgTenureLeavers,
      decimals: 2,
      suffix: ' yrs',
      localeFormat: false,
      caption: `Retained employees average ${analytics.avgTenureStayers.toFixed(2)} yrs`,
      icon: Clock,
      accentClass: 'text-slate-950',
      iconColor: 'text-slate-600',
    },
  ];

  const breakdownItems = [
    {
      label: 'Voluntary Exits',
      value: analytics.voluntaryExits.toLocaleString(),
      detail: 'Employee-initiated separations',
      valueClass: 'text-cyan-800',
    },
    {
      label: 'Involuntary Exits',
      value: analytics.involuntaryExits.toLocaleString(),
      detail: 'Performance / restructuring separations',
      valueClass: 'text-violet-700',
    },
    {
      label: 'Voluntary Share of Total Exits',
      value: formatPct(analytics.voluntaryShare),
      detail: `${analytics.voluntaryExits.toLocaleString()} of ${analytics.totalExits.toLocaleString()} total exits`,
      valueClass: 'text-slate-950',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Four Animated KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {primaryCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{ animationDelay: `${index * 60}ms` }}
              className="animate-fade-slide-up bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-slate-600 tracking-wide">{card.label}</p>
                <Icon className={`w-4 h-4 shrink-0 ${card.iconColor}`} aria-hidden="true" />
              </div>
              <p
                className={`mt-3 text-3xl sm:text-[2rem] font-semibold tracking-tight ${card.accentClass}`}
              >
                <AnimatedNumber
                  value={card.value}
                  decimals={card.decimals}
                  suffix={card.suffix}
                  localeFormat={card.localeFormat}
                />
              </p>
              <p className="mt-2.5 text-xs text-slate-500 tabular-nums leading-snug">
                {card.caption}
              </p>
            </div>
          );
        })}
      </div>

      {/* Voluntary / Involuntary / Voluntary Share Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {breakdownItems.map((item) => (
          <div
            key={item.label}
            className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl px-5 sm:px-6 py-4 shadow-sm flex items-center justify-between gap-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-600">{item.label}</p>
              <p className="mt-1 text-xs text-slate-400 truncate">{item.detail}</p>
            </div>
            <p className={`text-xl font-semibold tabular-figures shrink-0 ${item.valueClass}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
