import React, { useMemo, useState } from 'react';
import { Calculator, ChevronDown, ChevronUp, MessageSquareText } from 'lucide-react';
import { EmployeeRecord, FilterState } from '../types/hr';
import { AnalyticsResult } from '../utils/analytics';
import {
  ASK_QUESTION_CHIPS,
  AskQuestionId,
  answerDataQuestion,
} from '../utils/askTheDataEngine';

interface AskTheDataPanelProps {
  analytics: AnalyticsResult;
  filteredRecords: EmployeeRecord[];
  filters: FilterState;
}

export const AskTheDataPanel: React.FC<AskTheDataPanelProps> = ({
  analytics,
  filteredRecords,
  filters,
}) => {
  const [selectedQuestion, setSelectedQuestion] =
    useState<AskQuestionId>('highest_department');
  const [showCalculation, setShowCalculation] = useState<boolean>(false);

  const answer = useMemo(
    () => answerDataQuestion(selectedQuestion, analytics, filteredRecords, filters),
    [selectedQuestion, analytics, filteredRecords, filters]
  );

  return (
    <section
      id="ask-the-data"
      aria-labelledby="ask-the-data-heading"
      className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-sm"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-700 tracking-wide">
            <MessageSquareText className="w-4 h-4 shrink-0" />
            <span>Interactive Cohort Q&amp;A</span>
          </div>
          <h3
            id="ask-the-data-heading"
            className="mt-1 font-editorial text-xl sm:text-2xl font-semibold text-slate-950"
          >
            Ask the Data
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Select a question to compute a verified answer directly from the active filtered
            dataset—no external AI or assumptions involved.
          </p>
        </div>

        <span className="text-xs text-slate-500 tabular-nums shrink-0">
          Active Cohort: {analytics.totalHeadcount.toLocaleString()} employees ·{' '}
          {analytics.totalExits.toLocaleString()} exits
        </span>
      </div>

      {/* Clickable Question Chips */}
      <div
        role="group"
        aria-label="Preset workforce questions"
        className="mt-5 flex flex-wrap gap-2.5"
      >
        {ASK_QUESTION_CHIPS.map((chip) => {
          const isActive = selectedQuestion === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setSelectedQuestion(chip.id)}
              aria-pressed={isActive}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                isActive
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-white text-slate-800 border border-slate-200 hover:border-violet-400 hover:text-violet-900'
              }`}
            >
              {chip.question}
            </button>
          );
        })}
      </div>

      {/* Conversational Answer Panel */}
      <div
        key={selectedQuestion}
        className="mt-6 pt-5 border-t border-slate-200/90 space-y-4 animate-fade-slide-up"
      >
        {/* Prompt Echo */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <p className="font-medium text-slate-700">
            Question: <span className="text-slate-950 font-semibold">{answer.question}</span>
          </p>
          <span className="truncate max-w-md">{answer.scopeLabel}</span>
        </div>

        {/* Response Body */}
        <div className="space-y-2">
          <p
            className={`font-editorial text-lg sm:text-xl font-semibold leading-snug ${
              answer.isMissingData ? 'text-slate-800' : 'text-slate-950'
            }`}
          >
            {answer.headlineAnswer}
          </p>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            {answer.detailAnswer}
          </p>
        </div>

        {/* Expandable "How was this calculated?" */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowCalculation((prev) => !prev)}
            aria-expanded={showCalculation}
            className="inline-flex items-center gap-2 text-xs font-semibold text-violet-700 hover:text-violet-900 cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md"
          >
            <Calculator className="w-3.5 h-3.5 shrink-0" />
            <span>How was this calculated?</span>
            {showCalculation ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>

          {showCalculation && (
            <div className="mt-3 pt-4 border-t border-slate-200/80 space-y-4 text-xs">
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <dt className="font-semibold text-slate-500">Formula</dt>
                  <dd className="mt-1 text-slate-900 font-medium">{answer.calculation.formula}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-500">Numerator</dt>
                  <dd className="mt-1 text-slate-900 tabular-nums">
                    {answer.calculation.numerator}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-500">Denominator</dt>
                  <dd className="mt-1 text-slate-900 tabular-nums">
                    {answer.calculation.denominator}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-500">Result</dt>
                  <dd className="mt-1 font-mono font-semibold text-violet-700 tabular-figures">
                    {answer.calculation.result}
                  </dd>
                </div>
              </dl>

              {answer.calculation.breakdown.length > 0 && (
                <div className="pt-3 border-t border-slate-200/70">
                  <p className="font-semibold text-slate-500 mb-2">Supporting Cohort Values</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1.5">
                    {answer.calculation.breakdown.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-3 py-1 border-b border-slate-200/50"
                      >
                        <span className="font-medium text-slate-800 truncate">{row.label}</span>
                        <span className="font-mono text-slate-600 tabular-figures shrink-0">
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
