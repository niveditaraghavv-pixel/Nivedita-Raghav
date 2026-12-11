import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { CheckCircle2, Download, FileText, LogOut, Menu, UploadCloud, X } from 'lucide-react';
import { BUILTIN_DATASET } from './data/builtinDataset';
import {
  auth,
  savePreferredSection,
  signOutUser,
  syncSignedInUserProfile,
} from './firebase';
import { DatasetMeta, EmployeeRecord, FilterState, NavSection } from './types/hr';
import { computeAnalytics, filterRecords, formatPct, getFilterOptions } from './utils/analytics';
import { generateHRStory } from './utils/storyEngine';
import { ParseResult } from './utils/fileParser';
import { downloadFilteredCSV, downloadHRStoryText } from './utils/exporters';
import { RetenSightLogo } from './components/Logo';
import { LoginPage } from './components/LoginPage';
import { FilterBar } from './components/FilterBar';
import { OverviewSection } from './components/OverviewSection';
import { AttritionExplorerSection } from './components/AttritionExplorerSection';
import { WorkforceSignalsSection } from './components/WorkforceSignalsSection';
import { StoryDeskSection } from './components/StoryDeskSection';
import { AskTheDataPanel } from './components/AskTheDataPanel';
import { DataExplorerSection } from './components/DataExplorerSection';
import { UploadModal } from './components/UploadModal';

const DEFAULT_META: DatasetMeta = {
  fileName: 'HR_Attrition_Dataset.xlsx (Built-in)',
  isDefault: true,
  recordCount: BUILTIN_DATASET.length,
  reportingPeriod: '1 Apr 2025 – 31 Mar 2026',
  loadedAt: 'Preloaded Official Dataset',
};

const NAV_LINKS: { id: NavSection; label: string }[] = [
  { id: 'overview', label: 'Executive Overview' },
  { id: 'explorer', label: 'Attrition Explorer' },
  { id: 'signals', label: 'Workforce Signals' },
  { id: 'story', label: 'Story Desk' },
  { id: 'ask', label: 'Ask the Data' },
  { id: 'data', label: 'Data Explorer' },
];

const INITIAL_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  overtime: 'All',
  attrition: 'All',
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  const [records, setRecords] = useState<EmployeeRecord[]>(BUILTIN_DATASET);
  const [datasetMeta, setDatasetMeta] = useState<DatasetMeta>(DEFAULT_META);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const navContainerRef = useRef<HTMLElement | null>(null);
  const navBtnRefs = useRef<Record<NavSection, HTMLButtonElement | null>>({
    overview: null,
    explorer: null,
    signals: null,
    story: null,
    ask: null,
    data: null,
  });
  const [underlineStyle, setUnderlineStyle] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });
  const toastTimerRef = useRef<number | null>(null);
  const syncedUidRef = useRef<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAvatarError(false);
      setAuthReady(true);
      if (!firebaseUser) {
        syncedUidRef.current = null;
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user || syncedUidRef.current === user.uid) return;
    syncedUidRef.current = user.uid;
    void syncSignedInUserProfile(user, 'overview')
      .then((preferred) => {
        setActiveSection(preferred);
      })
      .catch(() => {
        // Structured error logged in syncSignedInUserProfile; keep session responsive
      });
  }, [authReady, user]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const updateNavUnderline = useCallback(() => {
    const activeBtn = navBtnRefs.current[activeSection];
    if (!activeBtn) return;
    setUnderlineStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
    });
  }, [activeSection]);

  useLayoutEffect(() => {
    if (!user) return;
    updateNavUnderline();
    window.addEventListener('resize', updateNavUnderline);
    return () => window.removeEventListener('resize', updateNavUnderline);
  }, [updateNavUnderline, user]);

  const filterOptions = useMemo(() => getFilterOptions(records), [records]);

  const filteredRecords = useMemo(
    () => filterRecords(records, filters),
    [records, filters]
  );

  const analytics = useMemo(
    () => computeAnalytics(filteredRecords, records),
    [filteredRecords, records]
  );

  const story = useMemo(
    () => generateHRStory(analytics, filters, datasetMeta.reportingPeriod),
    [analytics, filters, datasetMeta.reportingPeriod]
  );

  const handleChangeFilter = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleDatasetLoaded = (result: ParseResult) => {
    if (!result.records) return;
    setRecords(result.records);
    setDatasetMeta({
      fileName: result.fileName ?? 'Uploaded Dataset',
      isDefault: false,
      recordCount: result.records.length,
      reportingPeriod: result.reportingPeriod ?? 'Custom Dataset Period',
      loadedAt: new Date().toLocaleTimeString(),
    });
    setFilters(INITIAL_FILTERS);
    showToast(
      `Dataset loaded: ${result.records.length.toLocaleString()} records from "${result.fileName}".`
    );
  };

  const handleRestoreDefault = () => {
    setRecords(BUILTIN_DATASET);
    setDatasetMeta(DEFAULT_META);
    setFilters(INITIAL_FILTERS);
    showToast('Restored built-in official dataset (1,200 employee records).');
  };

  const handleDownloadCSV = () => {
    downloadFilteredCSV(filteredRecords, filters);
    showToast(
      `Filtered CSV prepared (${filteredRecords.length.toLocaleString()} employee records).`
    );
  };

  const handleDownloadStory = () => {
    downloadHRStoryText(story, analytics, filters, datasetMeta.fileName);
    showToast('RetenSight Story Desk brief (.txt) prepared for download.');
  };

  const selectSection = (id: NavSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (user) {
      void savePreferredSection(user, id).catch(() => {});
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setActiveSection('overview');
    } catch {
      showToast('Unable to sign out right now. Please retry.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0B0E23] text-violet-100 p-6">
        <RetenSightLogo className="w-12 h-12 animate-gentle-float" />
        <p className="mt-4 font-editorial text-lg text-violet-100">Opening RetenSight...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const userInitial = (user.displayName || user.email || 'R').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col text-slate-100">
      {/* Top Navigation Bar — 3-zone contract */}
      <header className="sticky top-0 z-30 bg-[#0D1028]/85 backdrop-blur-md border-b border-violet-300/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: RetenSight Brand Mark & Wordmark */}
          <button
            type="button"
            onClick={() => selectSection('overview')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 rounded-xl"
          >
            <RetenSightLogo className="w-8 h-8 shrink-0" />
            <span className="font-editorial text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
              RetenSight
            </span>
          </button>

          {/* Zone 2: Clean 6-Item Navigation Links with Animated Lavender Underline */}
          <nav
            ref={navContainerRef}
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-6 relative h-full"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  ref={(el) => {
                    navBtnRefs.current[link.id] = el;
                  }}
                  type="button"
                  onClick={() => selectSection(link.id)}
                  className={`h-full px-0.5 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 ${
                    isActive ? 'text-violet-100' : 'text-slate-300 hover:text-violet-200'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
            {/* Sliding Active Section Underline */}
            <span
              aria-hidden="true"
              style={{
                transform: `translateX(${underlineStyle.left}px)`,
                width: `${underlineStyle.width}px`,
              }}
              className="pointer-events-none absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-violet-300 to-cyan-300 transition-all duration-200 ease-out motion-reduce:transition-none"
            />
          </nav>

          {/* Zone 3: Primary Upload Action + Authenticated User Sign Out + Mobile Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="h-9 px-3.5 sm:px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
            >
              <UploadCloud className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Upload Dataset</span>
              <span className="sm:hidden">Upload</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              title={`Signed in as ${user.displayName || user.email || 'User'} — Sign out`}
              className="h-9 px-2.5 sm:px-3 rounded-xl border border-violet-300/25 bg-[#16193B] hover:bg-violet-900/40 text-violet-100 text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
            >
              {user.photoURL && !avatarError ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account avatar'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-5 h-5 rounded-full object-cover border border-violet-300/40 shrink-0"
                />
              ) : (
                <span className="w-5 h-5 rounded-full bg-violet-500/35 text-violet-100 text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                  {userInitial}
                </span>
              )}
              <LogOut className="w-3.5 h-3.5 text-violet-300 shrink-0" />
              <span className="hidden xl:inline">Sign Out</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-xl text-violet-200 hover:text-white hover:bg-violet-900/40 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Nav Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="lg:hidden border-t border-violet-300/15 bg-[#101331] px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 animate-fade-slide-up"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => selectSection(link.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-violet-500/25 text-white border border-violet-300/40'
                      : 'text-slate-300 hover:bg-violet-900/30 hover:text-white'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Secondary Section Compact Masthead */}
      {activeSection !== 'overview' && (
        <section className="border-b border-violet-300/15 bg-[#0D1028]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-violet-200 tracking-wide">
                RetenSight · Workforce Intelligence &amp; Retention Analytics
                <span aria-hidden="true" className="mx-2 text-violet-400/60">·</span>
                <span className="text-cyan-200 tabular-nums">{datasetMeta.reportingPeriod}</span>
              </p>
              <p className="mt-1 text-sm text-slate-300 tabular-nums">
                Active Cohort:{' '}
                <strong className="text-white">{analytics.totalHeadcount.toLocaleString()}</strong>{' '}
                employees ·{' '}
                <strong className="text-cyan-300">{analytics.totalExits.toLocaleString()}</strong>{' '}
                exits ·{' '}
                <strong className="text-violet-300">
                  {formatPct(analytics.overallAttritionRate)}
                </strong>{' '}
                attrition
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadCSV}
                disabled={filteredRecords.length === 0}
                className="h-9 px-3.5 rounded-xl border border-violet-300/25 bg-[#15183A] hover:bg-violet-900/40 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>Filtered CSV</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadStory}
                disabled={story.isEmpty}
                className="h-9 px-3.5 rounded-xl border border-violet-400/40 bg-violet-500/20 hover:bg-violet-500/35 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-violet-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-violet-200 shrink-0" />
                <span>Download Story</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Main Analytics Workspace with Smooth Section Transitions */}
      <main id="analytics-workspace" className="flex-1 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {activeSection !== 'overview' && (
            <FilterBar
              filters={filters}
              options={filterOptions}
              totalCount={records.length}
              filteredCount={filteredRecords.length}
              filteredExits={analytics.totalExits}
              onChangeFilter={handleChangeFilter}
              onResetFilters={handleResetFilters}
            />
          )}

          <div key={activeSection} className="animate-fade-slide-up">
            {activeSection === 'overview' && (
              <OverviewSection
                analytics={analytics}
                story={story}
                datasetMeta={datasetMeta}
                filteredRecords={filteredRecords}
                filters={filters}
                filterOptions={filterOptions}
                totalCount={records.length}
                filteredCount={filteredRecords.length}
                onChangeFilter={handleChangeFilter}
                onResetFilters={handleResetFilters}
                onNavigate={selectSection}
                onExploreData={() => selectSection('explorer')}
                onDownloadCSV={handleDownloadCSV}
                onDownloadStory={handleDownloadStory}
              />
            )}

            {activeSection === 'explorer' && (
              <AttritionExplorerSection
                analytics={analytics}
                filteredRecords={filteredRecords}
                filters={filters}
                datasetMeta={datasetMeta}
                onResetFilters={handleResetFilters}
                onDatasetLoaded={handleDatasetLoaded}
                onRestoreDefault={handleRestoreDefault}
                onDownloadCSV={handleDownloadCSV}
              />
            )}

            {activeSection === 'signals' && (
              <WorkforceSignalsSection analytics={analytics} />
            )}

            {activeSection === 'story' && (
              <StoryDeskSection
                story={story}
                analytics={analytics}
                filteredRecords={filteredRecords}
                filters={filters}
                onDownloadStory={handleDownloadStory}
              />
            )}

            {activeSection === 'ask' && (
              <div className="space-y-6">
                <div className="px-1">
                  <p className="text-xs font-semibold text-violet-200 tracking-wide">
                    RetenSight · Ask the Data
                  </p>
                  <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-white">
                    Instant Workforce Answers From Verified Cohort Metrics
                  </h2>
                  <p className="mt-1 text-sm text-violet-100/80 max-w-2xl">
                    Interrogate the active filtered dataset with preset questions and inspect exact
                    numerators, denominators, and calculation steps.
                  </p>
                </div>

                <AskTheDataPanel
                  analytics={analytics}
                  filteredRecords={filteredRecords}
                  filters={filters}
                />
              </div>
            )}

            {activeSection === 'data' && (
              <DataExplorerSection
                analytics={analytics}
                filteredRecords={filteredRecords}
                filters={filters}
                datasetMeta={datasetMeta}
                onResetFilters={handleResetFilters}
                onDatasetLoaded={handleDatasetLoaded}
                onRestoreDefault={handleRestoreDefault}
                onDownloadCSV={handleDownloadCSV}
              />
            )}
          </div>
        </div>
      </main>

      {/* Commercial Footer */}
      <footer className="border-t border-violet-300/15 bg-[#0D1028]/70 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <RetenSightLogo className="w-5 h-5 shrink-0" />
            <span>
              <strong className="text-violet-100 font-semibold">RetenSight</strong> — Workforce
              Intelligence &amp; Retention Analytics
            </span>
          </div>
          <span className="tabular-nums text-violet-200/60">
            See the Patterns. Understand the Exits. Strengthen Retention. · {datasetMeta.reportingPeriod}
          </span>
        </div>
      </footer>

      {/* Success Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#14173A] border border-violet-300/40 text-violet-50 rounded-2xl px-4 py-3 shadow-2xl flex items-start gap-3 animate-fade-slide-up"
        >
          <CheckCircle2 className="w-4 h-4 text-cyan-300 mt-0.5 shrink-0" />
          <p className="text-xs sm:text-sm font-medium leading-snug flex-1">{toastMessage}</p>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-violet-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Global Upload Modal */}
      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        datasetMeta={datasetMeta}
        onDatasetLoaded={handleDatasetLoaded}
        onRestoreDefault={handleRestoreDefault}
      />
    </div>
  );
}
