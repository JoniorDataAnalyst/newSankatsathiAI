import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { PhoneCall, FileEdit, ClipboardList, WifiOff, AlertTriangle, X } from 'lucide-react';
import Header from './components/Header';
import TelemetryStrip from './components/TelemetryStrip';
import DashboardOverview from './components/DashboardOverview';
import IntakePanel from './components/IntakePanel';
import SituationRoom from './components/SituationRoom';
import {
  analyzeReport,
  clarifyReport,
  fetchDemoPreview,
  fetchHealth,
  fetchReports,
  fetchScenarios,
  fetchSharedReport,
  patchReport,
  removeReport,
} from './services/apiClient';

const ReportsHistory = lazy(() => import('./components/ReportsHistory'));
const ResourceDirectory = lazy(() => import('./components/ResourceDirectory'));
const SettingsModal = lazy(() => import('./components/SettingsModal'));

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobilePane, setMobilePane] = useState('intake');
  const [uiLang, setUiLang] = useState('both');
  const [health, setHealth] = useState({
    geminiConfigured: false,
    model: 'gemini-2.5-flash',
    verifiedResourcesCount: 15,
    urls: [],
  });
  const [scenarios, setScenarios] = useState([]);
  const [preloadedScenario, setPreloadedScenario] = useState(null);
  const [scenarioNonce, setScenarioNonce] = useState(0);
  const [reports, setReports] = useState([]);
  const [currentReport, setCurrentReport] = useState(null);
  const [sharedReadOnly, setSharedReadOnly] = useState(false);
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [loading, setLoading] = useState(false);
  const [clarifying, setClarifying] = useState(false);
  const [error, setError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const loadHealthAndData = useCallback(async () => {
    try {
      const [h, sc, rep] = await Promise.all([
        fetchHealth(),
        fetchScenarios(),
        fetchReports(),
      ]);
      setHealth(h);
      setScenarios(sc.scenarios || []);
      setReports(rep.reports || []);
      setError('');
    } catch (err) {
      setError(err?.message || 'Unable to connect to SankatSetu AI backend.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchHealth(), fetchScenarios(), fetchReports()])
      .then(([h, sc, rep]) => {
        if (!active) return;
        setHealth(h);
        setScenarios(sc.scenarios || []);
        setReports(rep.reports || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to connect to SankatSetu AI backend.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = uiLang === 'hi' ? 'hi' : 'en';
    }
  }, [uiLang]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareToken = params.get('share');
    if (!shareToken) return;
    fetchSharedReport(shareToken)
      .then((data) => {
        if (data?.report) {
          setCurrentReport(data.report);
          setSharedReadOnly(true);
          setActiveTab('triage');
          setMobilePane('result');
        }
      })
      .catch((err) => {
        setError(err?.message || 'Shared responder link could not be loaded.');
      });
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const selectTab = useCallback(
    (nextTab) => {
      if (activeTab === 'triage' && nextTab !== 'triage') {
        setPreloadedScenario(null);
      }
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  async function handleAnalyze(payload) {
    setLoading(true);
    setError('');
    setSharedReadOnly(false);
    setMobilePane('result');
    try {
      const { report } = await analyzeReport(payload);
      setCurrentReport(report);
      setReports((prev) => [report, ...prev.filter((r) => r.id !== report.id)]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || 'Analysis failed.');
      setMobilePane('intake');
      if (err.code === 'MISSING_API_KEY') {
        setSettingsOpen(true);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadOfflineDemo() {
    setLoading(true);
    setError('');
    setSharedReadOnly(false);
    try {
      const { report } = await fetchDemoPreview();
      setCurrentReport(report);
      setMobilePane('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || 'Could not load offline preview.');
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleStep(reportId, stepId) {
    try {
      setError('');
      const { report } = await patchReport(reportId, { toggleStepId: stepId });
      setCurrentReport(report);
      setReports((prev) => prev.map((r) => (r.id === report.id ? report : r)));
    } catch (err) {
      setError(err?.message || 'Could not update checklist step.');
    }
  }

  async function handleStatusChange(reportId, status) {
    try {
      setError('');
      const { report } = await patchReport(reportId, { status });
      setCurrentReport(report);
      setReports((prev) => prev.map((r) => (r.id === report.id ? report : r)));
    } catch (err) {
      setError(err?.message || 'Could not update incident status.');
    }
  }

  async function handleClarify(reportId, followUpPayload) {
    setClarifying(true);
    setError('');
    try {
      const payload =
        typeof followUpPayload === 'string'
          ? { text: followUpPayload, outputLanguage: uiLang }
          : { ...followUpPayload, outputLanguage: uiLang };
      const { report } = await clarifyReport(reportId, payload);
      setCurrentReport(report);
      setReports((prev) => prev.map((r) => (r.id === report.id ? report : r)));
      return true;
    } catch (err) {
      setError(err.message || 'Could not update report.');
      return false;
    } finally {
      setClarifying(false);
    }
  }

  async function handleDeleteReport(id) {
    try {
      setError('');
      await removeReport(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
      if (currentReport?.id === id) {
        setCurrentReport(null);
      }
    } catch (err) {
      setError(err?.message || 'Could not delete saved report.');
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-command-grid min-h-screen overflow-x-hidden pb-16 sm:pb-10">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>

        <Header
          activeTab={activeTab}
          setActiveTab={selectTab}
          uiLang={uiLang}
          setUiLang={setUiLang}
          geminiConfigured={Boolean(health.geminiConfigured)}
          reportCount={reports.length}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {isOffline && (
          <div
            role="status"
            aria-live="polite"
            className="no-print border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
          >
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-bold">
                <WifiOff className="h-4 w-4 text-amber-700" aria-hidden="true" />
                Offline Mode: Drafts are auto-saved locally. Verified Helplines &amp; 112 Call remain available.
              </span>
              <button
                type="button"
                onClick={() => selectTab('directory')}
                className="rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-bold text-white"
              >
                Open Offline Helplines
              </button>
            </div>
          </div>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto min-w-0 max-w-7xl px-3 py-4 focus:outline-none sm:px-6 sm:py-6"
        >
          <TelemetryStrip
            reports={reports}
            currentReport={currentReport}
            health={health}
            uiLang={uiLang}
            onSelectActiveTab={selectTab}
          />

          {error && (activeTab !== 'triage' || mobilePane === 'result') && (
            <div
              role="alert"
              className="no-print mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800 shadow-xs"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                {error}
              </span>
              <button
                type="button"
                onClick={() => setError('')}
                aria-label="Dismiss error notification"
                className="rounded-lg p-1 text-rose-700 hover:bg-rose-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div
                key="tab-dashboard"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <DashboardOverview
                  uiLang={uiLang}
                  scenarios={scenarios}
                  reports={reports}
                  onStartTriage={() => {
                    setSharedReadOnly(false);
                    setActiveTab('triage');
                    setMobilePane('intake');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onLaunchScenario={(sc) => {
                    setSharedReadOnly(false);
                    setPreloadedScenario(sc);
                    setScenarioNonce((n) => n + 1);
                    setActiveTab('triage');
                    setMobilePane('intake');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenDirectory={() => {
                    setActiveTab('directory');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenReport={(rep) => {
                    setSharedReadOnly(false);
                    setCurrentReport(rep);
                    setActiveTab('triage');
                    setMobilePane('result');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </motion.div>
            )}

            {activeTab === 'triage' && (
              <motion.div
                key="tab-triage"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <div
                  role="tablist"
                  aria-label="Triage mobile view switcher"
                  className="no-print mb-4 grid grid-cols-2 gap-2 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200 lg:hidden"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mobilePane === 'intake'}
                    onClick={() => setMobilePane('intake')}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                      mobilePane === 'intake'
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <FileEdit className="h-4 w-4" aria-hidden="true" />
                    {uiLang === 'hi' ? '1. रिपोर्ट दर्ज करें' : '1. Report Input'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mobilePane === 'result'}
                    onClick={() => setMobilePane('result')}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                      mobilePane === 'result'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                    {uiLang === 'hi' ? '2. कार्ययोजना और मदद' : '2. Action Plan'}
                    {(currentReport || loading) && (
                      <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                  <div className={`min-w-0 lg:col-span-5 ${mobilePane === 'intake' ? 'block' : 'hidden lg:block'}`}>
                    <IntakePanel
                      key={`intake-${scenarioNonce}`}
                      uiLang={uiLang}
                      scenarios={scenarios}
                      preloadedScenario={preloadedScenario}
                      onAnalyze={handleAnalyze}
                      onLoadOfflineDemo={handleLoadOfflineDemo}
                      loading={loading}
                      error={error}
                      geminiConfigured={Boolean(health.geminiConfigured)}
                      onOpenSettings={() => setSettingsOpen(true)}
                    />
                  </div>

                  <div className={`min-w-0 lg:col-span-7 ${mobilePane === 'result' ? 'block' : 'hidden lg:block'}`}>
                    <SituationRoom
                      report={currentReport}
                      readOnly={sharedReadOnly}
                      loading={loading}
                      uiLang={uiLang}
                      onToggleStep={handleToggleStep}
                      onStatusChange={handleStatusChange}
                      onClarify={handleClarify}
                      clarifying={clarifying}
                      onOpenSettings={() => setSettingsOpen(true)}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'history' && (
              <motion.div
                key="tab-history"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <Suspense
                  fallback={
                    <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" aria-busy="true" />
                  }
                >
                  <ReportsHistory
                    reports={reports}
                    uiLang={uiLang}
                    onSelectReport={(rep) => {
                      setSharedReadOnly(false);
                      setCurrentReport(rep);
                      setActiveTab('triage');
                      setMobilePane('result');
                    }}
                    onDeleteReport={handleDeleteReport}
                  />
                </Suspense>
              </motion.div>
            )}

            {activeTab === 'directory' && (
              <motion.div
                key="tab-directory"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <Suspense
                  fallback={
                    <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" aria-busy="true" />
                  }
                >
                  <ResourceDirectory uiLang={uiLang} />
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <div className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2 backdrop-blur sm:hidden">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold text-slate-700">
              {uiLang === 'hi' ? 'तत्काल जीवन संकट?' : 'Immediate life danger?'}
            </span>
            <a
              href="tel:112"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-sm"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              Call 112 SOS
            </a>
          </div>
        </div>

        <footer className="no-print mx-auto mt-6 hidden max-w-7xl px-6 text-center text-[11px] text-slate-600 sm:block">
          SankatSetu AI separates observed/reported facts from unverified AI inferences, resolves real OpenStreetMap facilities, and provides only verified national emergency helplines. In life-threatening emergencies, always call{' '}
          <a href="tel:112" className="font-bold text-rose-700 underline">
            112
          </a>{' '}
          (India) or your local emergency number directly.
        </footer>

        <Suspense fallback={null}>
          {settingsOpen && (
            <SettingsModal
              isOpen={settingsOpen}
              onClose={() => setSettingsOpen(false)}
              health={health}
              onKeyUpdated={loadHealthAndData}
            />
          )}
        </Suspense>
      </div>
    </MotionConfig>
  );
}
