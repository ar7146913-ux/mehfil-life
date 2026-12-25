import React from 'react';
import { Home, MessageCircle, Radio, User, Coins, Gift, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isVerifiedOwnerIdentity } from '../firebase';
import { MainTab } from '../types/app';
import { RoleBadges } from './OfficialBadges';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeTab,
    setActiveTab,
    subPage,
    user,
    firebaseUser,
    toast,
    messages,
    unreadNotifCount,
    setShowDailyReward,
    openSubPage,
  } = useApp();
  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );
  const unreadCount = messages.reduce((acc, m) => acc + m.unread, 0) + unreadNotifCount;

  const navItems: { id: MainTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'message', label: 'Message', icon: <MessageCircle className="w-5 h-5" />, badge: unreadCount },
    { id: 'me', label: 'Me', icon: <User className="w-5 h-5" /> },
  ];

  const showBottomNav = subPage === 'none';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 md:fixed md:inset-y-0 bg-white border-r border-slate-200/90 z-30">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400 flex items-center justify-center text-white shadow-md shadow-violet-500/20">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-extrabold text-lg tracking-tight text-slate-900 block leading-tight">
              Mehfil Life
            </span>
            <span className="text-xs text-violet-600 font-semibold">Voice Party & Live Rooms</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id && subPage === 'none';
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-all min-h-[44px] ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge ? (
                  <span
                    className={`text-xs font-mono tabular-nums px-2 py-0.5 rounded-full ${
                      isActive ? 'bg-white text-violet-700 font-bold' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <button
            onClick={() => setActiveTab('me')}
            className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-left transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white font-bold text-xs overflow-hidden flex items-center justify-center shrink-0 border border-white shadow-xs">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.nickname || 'User DP'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                (user.nickname?.trim()?.slice(0, 1) || 'M').toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 truncate">
                {user.nickname?.trim() || 'Mehfil User'}
              </div>
              <div className="text-[10px] font-mono font-bold text-teal-700 truncate">
                {user.userId ? `ID: ${user.userId}` : 'ID: Assigning...'}
              </div>
            </div>
          </button>

          <button
            onClick={() => {
              setActiveTab('me');
              openSubPage('wallet');
            }}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-violet-50 to-amber-50 hover:from-violet-100 hover:to-amber-100 border border-violet-200/70 transition-colors"
          >
            <span className="flex items-center gap-2 text-xs font-semibold text-violet-900">
              <Coins className="w-4 h-4 text-amber-500" />
              My Coins
            </span>
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {user.coins.toLocaleString()}
            </span>
          </button>

          <button
            onClick={() => setShowDailyReward(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 text-white text-xs font-semibold transition-all min-h-[44px] shadow-sm"
          >
            <Gift className="w-4 h-4" />
            <span>{user.signedToday ? 'Daily Check-In (Signed)' : 'Daily Reward'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className={`flex-1 md:ml-64 lg:ml-72 min-h-screen ${showBottomNav ? 'pb-28 md:pb-8' : 'pb-8'}`}>
        {/* Top Global Role & Owner Header Bar */}
        {subPage === 'none' && activeTab !== 'me' && (
          <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 h-12 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400 flex items-center justify-center text-white md:hidden shrink-0">
                <Radio className="w-3.5 h-3.5" />
              </div>
              <span className="font-display font-extrabold text-sm bg-gradient-to-r from-violet-700 to-fuchsia-600 bg-clip-text text-transparent shrink-0">
                Mehfil Life
              </span>
              <RoleBadges
                isOwner={isVerifiedOwner}
                isOfficial={user.isOfficial}
                isOfficialHost={user.isOfficialHost}
                isOfficialReseller={user.isOfficialReseller}
                compact
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setActiveTab('me')}
                className="min-h-[34px] pl-1 pr-2 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-[11px] font-mono font-bold flex items-center gap-1.5 transition-colors"
                title="My Profile & User ID"
              >
                <span className="w-6 h-6 rounded-full bg-violet-600 text-white text-[10px] font-bold overflow-hidden flex items-center justify-center shrink-0">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.nickname || 'User DP'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (user.nickname?.trim()?.slice(0, 1) || 'M').toUpperCase()
                  )}
                </span>
                <span className="hidden sm:inline text-teal-700">
                  {user.userId ? `ID:${user.userId}` : 'Me'}
                </span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('me');
                  openSubPage('wallet');
                }}
                className="min-h-[34px] px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-amber-900 text-[11px] font-mono font-bold flex items-center gap-1 tabular-nums transition-colors"
                title="My Coins Wallet"
              >
                <Coins className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {user.coins >= 1000000
                    ? `${(user.coins / 1000000).toFixed(1)}M`
                    : user.coins >= 10000
                      ? `${(user.coins / 1000).toFixed(1)}k`
                      : user.coins.toLocaleString()}
                </span>
              </button>

              {isVerifiedOwner && (
                <button
                  onClick={() => openSubPage('owner-panel')}
                  className="min-h-[34px] px-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 shadow-xs"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Owner Panel</span>
                </button>
              )}
            </div>
          </div>
        )}
        <div className="max-w-6xl mx-auto w-full">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      {showBottomNav && (
        <nav
          aria-label="Primary Bottom Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 pb-safe"
        >
          <div className="grid grid-cols-3 h-16 items-center">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
                    isActive ? 'text-violet-700' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <div
                    className={`relative px-4 py-1 rounded-full transition-colors ${
                      isActive ? 'bg-violet-100/90' : ''
                    }`}
                  >
                    {item.icon}
                    {item.badge ? (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </div>
                  <span className={`text-[11px] mt-0.5 tracking-tight ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Global Toast */}
      {toast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-xl bg-slate-900/95 text-white text-xs font-medium shadow-lg border border-slate-700/50 whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
