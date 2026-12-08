import React, { useState, useEffect } from 'react';
import { ShieldCheck, Clock, Lock, GitPullRequest } from 'lucide-react';
import { ArtifactRecord, useSscaStore } from '../../store/useSscaStore';
import { useGovernanceStore } from '../../store/useGovernanceStore';

export const HumanVerificationBar: React.FC<{ artifact: ArtifactRecord }> = ({ artifact }) => {
  const { verifyArtifact } = useSscaStore();
  const { getActiveUser, isAdmin, canContribute, setOpenCrModal } = useGovernanceStore();
  const activeUser = getActiveUser();
  const admin = isAdmin();
  const contributor = canContribute();

  const [showSignOff, setShowSignOff] = useState(false);
  const [officerName, setOfficerName] = useState(activeUser?.name ?? '');
  const [notes, setNotes] = useState('');
  const [locking, setLocking] = useState(false);

  useEffect(() => {
    if (activeUser?.name) setOfficerName(activeUser.name);
  }, [activeUser?.name]);

  const isVerified = artifact.verificationStatus === 'verified';

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admin || !officerName.trim()) return;
    setLocking(true);
    try {
      await verifyArtifact(artifact.id, officerName.trim(), notes.trim() || undefined);
      setShowSignOff(false);
    } finally {
      setLocking(false);
    }
  };

  if (isVerified) {
    return (
      <div className="flex items-center justify-between border-b border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
        <div className="flex items-center gap-1.5 font-semibold">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>VERIFIED &amp; LOCKED (v{artifact.version})</span>
          <span className="font-normal text-emerald-300/80">
            by {artifact.verifiedBy || 'Admin'}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300">
          <Lock className="h-3 w-3" /> Protected Main Branch
        </span>
      </div>
    );
  }

  return (
    <div className="border-b border-amber-500/30 bg-amber-500/10 px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 font-semibold text-amber-300">
          <Clock className="h-3.5 w-3.5" />
          <span>DRAFT v{artifact.version}: PENDING ADMIN APPROVAL</span>
        </div>
        {admin ? (
          <button
            onClick={() => setShowSignOff(!showSignOff)}
            className="rounded-md bg-[#C8F904] px-2.5 py-1 text-[11px] font-bold text-[#0E1A1F] hover:brightness-110"
          >
            {showSignOff ? 'Cancel' : 'Admin Approve & Lock'}
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] text-amber-200/90">
              <Lock className="h-3 w-3" /> Admin Sign-Off Only ({activeUser?.role ?? 'member'})
            </span>
            {contributor && (
              <button
                onClick={() => setOpenCrModal(true)}
                className="inline-flex items-center gap-1 rounded-md border border-[#C8F904]/50 bg-[#C8F904]/10 px-2 py-0.5 text-[10px] font-semibold text-[#C8F904] hover:bg-[#C8F904]/20"
              >
                <GitPullRequest className="h-3 w-3" /> Propose Change
              </button>
            )}
          </div>
        )}
      </div>

      {admin && showSignOff && (
        <form onSubmit={handleVerify} className="mt-2 flex flex-wrap items-center gap-2 border-t border-amber-500/20 pt-2">
          <input
            required
            value={officerName}
            onChange={(e) => setOfficerName(e.target.value)}
            placeholder="Admin Officer Name"
            className="flex-1 min-w-[140px] rounded-md border border-[#27424D] bg-[#0E1A1F] px-2.5 py-1 text-xs text-white focus:border-[#C8F904] focus:outline-none"
          />
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Sign-off note (optional)"
            className="flex-1 min-w-[140px] rounded-md border border-[#27424D] bg-[#0E1A1F] px-2.5 py-1 text-xs text-white focus:border-[#C8F904] focus:outline-none"
          />
          <button
            type="submit"
            disabled={locking}
            className="rounded-md bg-emerald-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {locking ? 'Locking...' : 'Confirm & Lock Verified'}
          </button>
        </form>
      )}
    </div>
  );
};
