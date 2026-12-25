import React, { useState } from 'react';
import {
  Building,
  CheckCircle2,
  Copy,
  Crown,
  Percent,
  Plus,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SubPageHeader } from './SubPageHeader';

export const AgencyPage: React.FC = () => {
  const {
    user,
    agencies,
    createAgency,
    joinAgency,
    leaveAgency,
    removeHostFromAgency,
    showToast,
  } = useApp();

  const [agencyNameInput, setAgencyNameInput] = useState('');
  const [agencyCodeInput, setAgencyCodeInput] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [mode, setMode] = useState<'view' | 'create' | 'join'>('view');
  const [submitting, setSubmitting] = useState(false);

  // Check if current user owns an agency
  const myOwnedAgency = agencies.find(
    (a) => a.ownerUserId === user.userId || a.ownerName === user.nickname
  );

  // Check if current user is an agency host
  const myJoinedAgency = agencies.find((a) =>
    a.hosts.some((h) => h.userId === user.userId)
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agencyNameInput.trim()) {
      showToast('Enter an Agency Name');
      return;
    }
    const cleanCode = agencyCodeInput.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (cleanCode.length < 3) {
      showToast('Enter a unique Agency Code (min 3 characters, e.g. PK-786)');
      return;
    }
    setSubmitting(true);
    try {
      const ok = await createAgency(agencyNameInput.trim(), cleanCode);
      if (ok) {
        setAgencyNameInput('');
        setAgencyCodeInput('');
        setMode('view');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = joinCodeInput.trim().toUpperCase();
    if (!cleanCode) {
      showToast('Enter the Agency Code to join');
      return;
    }
    setSubmitting(true);
    try {
      const ok = await joinAgency(cleanCode);
      if (ok) {
        setJoinCodeInput('');
        setMode('view');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <SubPageHeader title="Host Agency System" />

      <div className="px-4 sm:px-6 pt-4 space-y-5 max-w-2xl mx-auto">
        {/* Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-teal-800 via-teal-900 to-slate-900 text-white p-5 sm:p-6 space-y-3 shadow-md relative overflow-hidden">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-amber-300" />
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Official Agency Program
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            Mehfil Life Agency Guild
          </h2>
          <p className="text-xs text-teal-100/90 leading-relaxed">
            Agency Owners can manage 10 to 20 official Hosts and receive an automatic{' '}
            <strong className="text-amber-300 font-bold">5% commission</strong> from all their Hosts' live gift earnings!
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md p-3 border border-white/10">
              <div className="text-[10px] text-teal-200">Agency Commission</div>
              <div className="font-mono text-base font-black text-amber-300 mt-0.5">5% Direct</div>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md p-3 border border-white/10">
              <div className="text-[10px] text-teal-200">Max Hosts Per Agency</div>
              <div className="font-mono text-base font-black text-white mt-0.5">10 - 20 Hosts</div>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md p-3 border border-white/10 col-span-2 sm:col-span-1">
              <div className="text-[10px] text-teal-200">Host Share</div>
              <div className="font-mono text-base font-black text-emerald-400 mt-0.5">70% Retained</div>
            </div>
          </div>
        </div>

        {/* Agency Owner View */}
        {myOwnedAgency ? (
          <div className="space-y-4">
            <div className="rounded-3xl bg-white border border-teal-200 p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    Agency Owner Dashboard
                  </span>
                  <h3 className="font-display text-lg font-bold text-slate-900 mt-1">
                    {myOwnedAgency.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(myOwnedAgency.code);
                    showToast(`Copied Agency Code: ${myOwnedAgency.code}`);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-900 text-xs font-bold font-mono flex items-center gap-1.5 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Code: {myOwnedAgency.code}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500 font-medium">Recruited Hosts</div>
                  <div className="font-mono text-xl font-bold text-slate-900 mt-0.5">
                    {myOwnedAgency.hosts.length} / 20
                  </div>
                  <div className="text-[10px] text-slate-400">Max capacity: 20</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500 font-medium">5% Commission Earnings</div>
                  <div className="font-mono text-xl font-bold text-emerald-600 mt-0.5">
                    Rs. {myOwnedAgency.totalEarningsPkr.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-emerald-700">Auto-credited from hosts</div>
                </div>
              </div>

              {/* Recruited Hosts List */}
              <div className="space-y-2 pt-2">
                <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>My Agency Hosts ({myOwnedAgency.hosts.length})</span>
                  <span className="text-[11px] text-teal-700 font-mono">Give code to hosts to recruit</span>
                </div>

                {myOwnedAgency.hosts.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500 space-y-1">
                    <Users className="w-6 h-6 text-slate-400 mx-auto" />
                    <div className="font-bold text-slate-700">No hosts recruited yet</div>
                    <p className="text-[11px]">
                      Share your Agency Code <strong>{myOwnedAgency.code}</strong> with hosts. When they enter it in the Agency page, they will be added here!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {myOwnedAgency.hosts.map((h) => (
                      <div
                        key={h.userId}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900">{h.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            ID: {h.userId} · Joined: {h.joinedAt}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right font-mono">
                            <div className="font-bold text-emerald-700">
                              +Rs. {h.earningsPkr.toLocaleString()}
                            </div>
                            <div className="text-[10px] text-slate-400">5% Earned</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeHostFromAgency(myOwnedAgency.id, h.userId)}
                            className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors"
                            title="Remove host"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : myJoinedAgency ? (
          /* Host's Agency Status */
          <div className="rounded-3xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs">
            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
              Agency Affiliation
            </span>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {myJoinedAgency.name}
            </h3>
            <p className="text-xs text-slate-600">
              You are an active host in <strong>{myJoinedAgency.name}</strong> (Owner: {myJoinedAgency.ownerName}).
            </p>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-600 flex items-center justify-between">
              <span>Agency Code: <strong>{myJoinedAgency.code}</strong></span>
              <button
                type="button"
                onClick={() => leaveAgency()}
                className="text-xs text-rose-600 font-bold hover:underline"
              >
                Leave Agency
              </button>
            </div>
          </div>
        ) : (
          /* Not in any agency: Actions to Create or Join */
          <div className="space-y-4">
            {mode === 'view' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode('create')}
                  className="p-5 rounded-3xl bg-white border border-teal-300 hover:border-teal-500 text-left space-y-2 shadow-xs transition-all"
                >
                  <div className="w-10 h-10 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center">
                    <Plus className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Create New Agency
                  </h3>
                  <p className="text-xs text-slate-500">
                    Become an Agency Owner, recruit 10-20 hosts, and earn 5% commission from all their earnings.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('join')}
                  className="p-5 rounded-3xl bg-white border border-slate-200 hover:border-teal-400 text-left space-y-2 shadow-xs transition-all"
                >
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Join an Agency
                  </h3>
                  <p className="text-xs text-slate-500">
                    Already invited by an Agency Owner? Enter their Agency Code to join their guild.
                  </p>
                </button>
              </div>
            )}

            {/* Create Agency Form */}
            {mode === 'create' && (
              <form
                onSubmit={handleCreate}
                className="rounded-3xl bg-white border border-teal-200 p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                    <Building className="w-4 h-4 text-teal-600" />
                    <span>Create Your Agency</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setMode('view')}
                    className="text-xs text-slate-400 hover:text-slate-600 font-bold"
                  >
                    Back
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Agency Name</label>
                  <input
                    type="text"
                    required
                    value={agencyNameInput}
                    onChange={(e) => setAgencyNameInput(e.target.value)}
                    placeholder="e.g. Royal Star Agency / Mehfil Kings"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Unique Agency Code (For hosts to join)
                  </label>
                  <input
                    type="text"
                    required
                    value={agencyCodeInput}
                    onChange={(e) => setAgencyCodeInput(e.target.value.toUpperCase())}
                    placeholder="e.g. STAR-786"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-xs font-bold text-slate-900 focus:outline-none focus:border-teal-600 uppercase"
                  />
                </div>

                <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-[11px] text-teal-900 font-medium">
                  Agency Owners receive 5% commission from all live gifts received by their 10-20 hosts.
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setMode('view')}
                    className="h-11 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                  >
                    {submitting ? 'Creating...' : 'Create Agency'}
                  </button>
                </div>
              </form>
            )}

            {/* Join Agency Form */}
            {mode === 'join' && (
              <form
                onSubmit={handleJoin}
                className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-amber-600" />
                    <span>Join an Agency</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setMode('view')}
                    className="text-xs text-slate-400 hover:text-slate-600 font-bold"
                  >
                    Back
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Enter Agency Code (Provided by Agency Owner)
                  </label>
                  <input
                    type="text"
                    required
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="e.g. STAR-786"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-xs font-bold text-slate-900 focus:outline-none focus:border-teal-600 uppercase"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setMode('view')}
                    className="h-11 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold"
                  >
                    {submitting ? 'Joining...' : 'Join Agency'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
