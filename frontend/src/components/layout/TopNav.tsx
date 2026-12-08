import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageSquare, BarChart3, Workflow, GitBranch, LogOut } from 'lucide-react';
import { useGovernanceStore } from '../../store/useGovernanceStore';

export const TopNav: React.FC = () => {
  const location = useLocation();
  const governance = useGovernanceStore((s) => s.governance);
  const authUser = useGovernanceStore((s) => s.authUser);
  const logout = useGovernanceStore((s) => s.logout);
  const isViewer = authUser?.role === 'viewer';
  const openPrs = (governance?.change_requests ?? []).filter((c) => c.status === 'open').length;

  const navLinkClass = (active: boolean) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
      active
        ? 'bg-[#122229] text-white'
        : 'text-slate-400 hover:bg-[#0E1A1F] hover:text-slate-200'
    }`;

  return (
    <header className="relative z-40 flex h-12 shrink-0 items-center justify-between border-b border-[#14252C] bg-[#081014] px-4">
      <div className="flex items-center gap-5">
        <Link to={isViewer ? '/analytics' : '/'} className="flex items-center select-none" aria-label="SSCA Home">
          <span
            className="text-lg font-bold italic tracking-wider text-[#C8F904]"
            style={{ fontFamily: "'Chakra Petch', sans-serif" }}
          >
            SSCA
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {!isViewer && (
            <Link to="/" className={navLinkClass(location.pathname === '/')}>
              <MessageSquare className={`h-3.5 w-3.5 ${location.pathname === '/' ? 'text-[#C8F904]' : ''}`} />
              Chat
            </Link>
          )}
          <Link to="/analytics" className={navLinkClass(location.pathname === '/analytics')}>
            <BarChart3 className={`h-3.5 w-3.5 ${location.pathname === '/analytics' ? 'text-[#C8F904]' : ''}`} />
            Analytics
          </Link>
          {!isViewer && (
            <Link to="/automation" className={navLinkClass(location.pathname === '/automation')}>
              <Workflow className={`h-3.5 w-3.5 ${location.pathname === '/automation' ? 'text-[#C8F904]' : ''}`} />
              Agent Tools
            </Link>
          )}
          <Link to="/governance" className={navLinkClass(location.pathname === '/governance')}>
            <GitBranch className={`h-3.5 w-3.5 ${location.pathname === '/governance' ? 'text-[#C8F904]' : ''}`} />
            Team Progress
            {openPrs > 0 && (
              <span className="ml-0.5 rounded-full bg-[#C8F904] px-1.5 py-0.2 text-[10px] font-bold text-[#081014]">
                {openPrs}
              </span>
            )}
          </Link>
        </nav>
      </div>

      <div className="flex items-center gap-2.5">
        {authUser && (
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-white/10 bg-[#0d1f24] px-2.5 py-1 text-xs text-slate-200">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/20 text-[10px] font-bold text-cyan-300">
              {authUser.avatar_initials}
            </span>
            <span className="font-medium max-w-[110px] truncate">{authUser.name}</span>
            <span className="rounded-full border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-cyan-300">
              {authUser.role}
            </span>
          </div>
        )}
        <button
          onClick={logout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-400/40 hover:text-rose-300 transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          Log Out
        </button>
      </div>
    </header>
  );
};
