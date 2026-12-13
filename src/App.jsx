import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { PhoneCall, FileEdit, ClipboardList, WifiOff } from 'lucide-react';
import Header from './components/Header';
import TelemetryStrip from './components/TelemetryStrip';
import DashboardOverview from './components/DashboardOverview';
import IntakePanel from './components/IntakePanel';
import SituationRoom from './components/SituationRoom';
import ReportsHistory from './components/ReportsHistory';
import ResourceDirectory from './components/ResourceDirectory';
import SettingsModal from './components/SettingsModal';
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

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'triage' | 'history' | 'directory'
  const [mobilePane, setMobilePane] = useState('intake'); // 'intake' | 'result'
  const [uiLang, setUiLang] = useState('both'); // 'en' | 'hi' | 'both'
  const [health, setHealth] = useState({ geminiConfigured: false, model: 'gemini-2.5-flash', urls: [] });
  const [scenarios, setScenarios] = useState([]);
  const [preloadedScenario, setPreloadedScenario] = useState(null);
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
    } catch {
      // Backend might be offline or restarting
    }
  }, []);

  useEffect(() => {
    loadHealthAndData();
  }, [loadHealthAndData]);

  // Check for Responder Share Link (?share=TOKEN)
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
      .catch(() => {});
  }, []);

  // Track browser online/offline state for disaster survival banner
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
      const { report } = await patchReport(reportId, { toggleStepId: stepId });
      setCurrentReport(report);
      setReports((prev) => prev.map((r) => (r.id === report.id ? report : r)));
    } catch {
      // ignore transient error
    }
  }

  async function handleStatusChange(reportId, status) {
    try {
      const { report } = await patchReport(reportId, { status });
      setCurrentReport(report);
      setReports((prev) => prev.map((r) => (r.id === report.id ? report : r)));
    } catch {
      // ignore transient error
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
    } catch (err) {
      setError(err.message || 'Could not update report.');
    } finally {
      setClarifying(false);
    }
  }

  async function handleDeleteReport(id) {
    try {
      await removeReport(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
      if (currentReport?.id === id) {
        setCurrentReport(null);
      }
    } catch {
      // ignore
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-command-grid min-h-screen overflow-x-hidden pb-16 sm:pb-10">
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          uiLang={uiLang}
          setUiLang={setUiLang}
          geminiConfigured={Boolean(health.geminiConfigured)}
          reportCount={reports.length}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Offline Disaster Survival Mode Banner */}
        {isOffline && (
          <div className="no-print border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-bold">
                <WifiOff className="h-4 w-4 text-amber-700" />
                Offline Mode: Drafts are auto-saved locally. Verified Helplines &amp; 112 Call remain available.
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('directory')}
                className="rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-bold text-white"
              >
                Open Offline Helplines
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto min-w-0 max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
          {/* Executive Dashboard Telemetry Ribbon */}
          <TelemetryStrip
            reports={reports}
            currentReport={currentReport}
            health={health}
            uiLang={uiLang}
            onSelectActiveTab={setActiveTab}
          />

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
                {/* Mobile Sub-Pane Switcher */}
                <div className="no-print mb-4 grid grid-cols-2 gap-2 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobilePane('intake')}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                      mobilePane === 'intake'
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <FileEdit className="h-4 w-4" />
                    {uiLang === 'hi' ? '1. रिपोर्ट दर्ज करें' : '1. Report Input'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobilePane('result')}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                      mobilePane === 'result'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <ClipboardList className="h-4 w-4" />
                    {uiLang === 'hi' ? '2. कार्ययोजना और मदद' : '2. Action Plan'}
                    {(currentReport || loading) && (
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                  <div className={`min-w-0 lg:col-span-5 ${mobilePane === 'intake' ? 'block' : 'hidden lg:block'}`}>
                    <IntakePanel
                      uiLang={uiLang}
                      scenarios={scenarios}
                      preloadedScenario={preloadedScenario}
                      onClearPreloaded={() => setPreloadedScenario(null)}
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
                <ResourceDirectory uiLang={uiLang} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Mobile Emergency Quick Call Bar */}
        <div className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-2 backdrop-blur sm:hidden">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold text-slate-600">
              {uiLang === 'hi' ? 'तत्काल जीवन संकट?' : 'Immediate life danger?'}
            </span>
            <a
              href="tel:112"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-sm"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Call 112 SOS
            </a>
          </div>
        </div>

        {/* Desktop Disclaimer Footer */}
        <footer className="no-print mx-auto mt-6 hidden max-w-7xl px-6 text-center text-[11px] text-slate-500 sm:block">
          SankatSetu AI separates observed/reported facts from unverified AI inferences, resolves real OpenStreetMap facilities, and provides only verified national emergency helplines. In life-threatening emergencies, always call{' '}
          <a href="tel:112" className="font-bold text-rose-700 underline">
            112
          </a>{' '}
          (India) or your local emergency number directly.
        </footer>

        <SettingsModal
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          health={health}
          onKeyUpdated={loadHealthAndData}
        />
      </div>
    </MotionConfig>
  );
}
