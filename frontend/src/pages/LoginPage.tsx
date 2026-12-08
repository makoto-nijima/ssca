import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { useGovernanceStore } from '../store/useGovernanceStore';
import { useSscaStore } from '../store/useSscaStore';

export const LoginPage: React.FC = () => {
  const { login, loading } = useGovernanceStore();
  const refreshWorkspace = useSscaStore((s) => s.refreshWorkspace);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password);
      await refreshWorkspace().catch(() => {});
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : 'Sign-in failed');
    }
  };

  const fillDemo = (target: 'admin' | 'team1' | 'team2') => {
    setError(null);
    if (target === 'admin') {
      setEmail('raka.pratama@nusantara-energy.co.id');
      setPassword('admin123');
    } else if (target === 'team1') {
      setEmail('siti.rahayu@nusantara-energy.co.id');
      setPassword('member123');
    } else {
      setEmail('hendra.wijaya@nusantara-energy.co.id');
      setPassword('member123');
    }
  };

  return (
    <div
      className="relative flex min-h-screen w-screen items-center justify-center overflow-hidden px-4"
      style={{
        background:
          'radial-gradient(circle at 20% 20%, rgba(200, 249, 4, 0.14) 0%, transparent 42%), radial-gradient(circle at 82% 78%, rgba(20, 184, 166, 0.22) 0%, transparent 46%), linear-gradient(135deg, #040b0e 0%, #091d24 52%, #061419 100%)',
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0a181d]/90 p-7 shadow-2xl backdrop-blur-xl">
        <div className="mb-6 text-center">
          <div
            className="text-3xl font-bold italic tracking-wider text-[#C8F904]"
            style={{ fontFamily: "'Chakra Petch', sans-serif" }}
          >
            SSCA
          </div>
          <h1 className="mt-2 text-base font-semibold text-white">
            Sign in to Compliance Workspace
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Invite-only access. Sign in with your Admin or Member credentials.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium text-slate-300 mb-1.5">
              Work Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-xl border border-white/10 bg-[#061115] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#C8F904]/60 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-white/10 bg-[#061115] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#C8F904]/60 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C8F904] py-2.5 text-sm font-bold text-[#061115] transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 border-t border-white/10 pt-4">
          <div className="text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
            Quick Fill Demo Accounts
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('admin')}
              className="flex items-center justify-center gap-1 rounded-xl border border-[#C8F904]/30 bg-[#C8F904]/10 py-2 text-[11px] font-semibold text-[#C8F904] hover:bg-[#C8F904]/20"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </button>
            <button
              type="button"
              onClick={() => fillDemo('team1')}
              className="flex items-center justify-center gap-1 rounded-xl border border-cyan-500/30 bg-cyan-500/10 py-2 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Team 1
            </button>
            <button
              type="button"
              onClick={() => fillDemo('team2')}
              className="flex items-center justify-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Team 2
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
