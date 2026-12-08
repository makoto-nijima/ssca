import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { TopNav } from './components/layout/TopNav';
import { McpModal } from './components/modals/McpModal';
import { KnowledgeModal } from './components/modals/KnowledgeModal';
import { WorkspacePage } from './pages/WorkspacePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AutomationPage } from './pages/AutomationPage';
import { FullHistoryPage } from './pages/FullHistoryPage';
import { GovernancePage } from './pages/GovernancePage';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { OpenChangeRequestModal } from './components/governance/OpenChangeRequestModal';
import { useSscaStore } from './store/useSscaStore';
import { useGovernanceStore } from './store/useGovernanceStore';

export default function App() {
  const { refreshWorkspace, setCheckingActive } = useSscaStore();
  const refreshGovernance = useGovernanceStore((s) => s.refreshGovernance);
  const authUser = useGovernanceStore((s) => s.authUser);

  useEffect(() => {
    if (!authUser) return;
    refreshWorkspace().catch(() => {});
    refreshGovernance().catch(() => {});

    const es = new EventSource('/api/events');
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'checklist:checking') {
          setCheckingActive(true);
        } else if (msg.type === 'checklist:updated') {
          refreshWorkspace().finally(() => setCheckingActive(false));
        } else if (msg.type === 'governance:updated') {
          refreshGovernance().catch(() => {});
        }
      } catch {
      }
    };
    return () => es.close();
  }, [authUser, refreshWorkspace, refreshGovernance, setCheckingActive]);

  if (!authUser) {
    return <LoginPage />;
  }

  if (authUser.role === 'admin') {
    return (
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AdminDashboardPage />
      </BrowserRouter>
    );
  }

  const isViewer = authUser.role === 'viewer';

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0E1A1F] text-slate-100">
        <TopNav />
        <Routes>
          <Route path="/" element={isViewer ? <Navigate to="/analytics" replace /> : <WorkspacePage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/automation" element={isViewer ? <Navigate to="/analytics" replace /> : <AutomationPage />} />
          <Route path="/governance" element={<GovernancePage />} />
          <Route path="/history" element={isViewer ? <Navigate to="/analytics" replace /> : <FullHistoryPage />} />
        </Routes>
        {!isViewer && <McpModal />}
        {!isViewer && <KnowledgeModal />}
        {!isViewer && <OpenChangeRequestModal />}
      </div>
    </BrowserRouter>
  );
}
