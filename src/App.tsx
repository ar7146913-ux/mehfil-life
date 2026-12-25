/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthFlowScreen } from './components/AuthFlowScreen';
import { AppShell } from './components/AppShell';
import { DailyRewardModal } from './components/DailyRewardModal';
import { HomePage } from './components/HomePage';
import { LiveRoomModal } from './components/LiveRoomModal';
import { MePage } from './components/MePage';
import { MessagePage } from './components/MessagePage';
import { UserProfileModal } from './components/UserProfileModal';
import { GrandEntryOverlay } from './components/room/GrandEntryOverlay';
import { BuyCoinsPage, SellCoinsPage } from './components/subpages/CoinTradePages';
import { CpFriendPage } from './components/subpages/CpFriendPage';
import { FamilyPage, FamilyRankingPage } from './components/subpages/FamilyPage';
import { HelpFeedbackPage } from './components/subpages/HelpFeedbackPage';
import { LanguagePage } from './components/subpages/LanguagePage';
import { LevelPage } from './components/subpages/LevelPage';
import { LuxuryShopView } from './components/subpages/LuxuryShopsPage';
import { MedalPage } from './components/subpages/MedalPage';
import { CoinSellerPanel } from './components/subpages/CoinSellerPanel';
import { OwnerAdminPanel } from './components/subpages/OwnerAdminPanel';
import { RocketGamePage } from './components/subpages/RocketGamePage';
import { TripleSevenSlotGame } from './components/games/TripleSevenSlotGame';
import { SettingsPage } from './components/subpages/SettingsPage';
import {
  EarnCashPage,
  GoldMinePage,
  InviteFriendsPage,
  MyItemsPage,
  RankingPage,
  StorePage,
} from './components/subpages/StoreAndItemsPages';
import { SvipPage } from './components/subpages/SvipPage';
import { WalletPage } from './components/subpages/WalletPage';
import { HostVerificationModal } from './components/HostVerificationModal';
import { WelcomeGiftModal } from './components/WelcomeGiftModal';
import { LeaderboardPage } from './components/subpages/LeaderboardPage';
import { AgencyPage } from './components/subpages/AgencyPage';
import { ApkDownloadPage } from './components/ApkDownloadPage';
import { AppUpdateModal } from './components/AppUpdateModal';
import { GiftGalleryPage } from './components/subpages/GiftGalleryPage';
import { AppProvider, useApp } from './context/AppContext';
import { isVerifiedOwnerIdentity } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';

function isDownloadUrlActive(): { active: boolean; inviteRef: string } {
  if (typeof window === 'undefined') return { active: false, inviteRef: '' };
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const pageParam = (params.get('page') || '').toLowerCase();
  
  // If running inside APK container (?apk=1) or launched from APK, never show download page
  const isApkContainer = params.get('apk') === '1' || sessionStorage.getItem('mehfil_in_apk') === '1';
  if (isApkContainer) {
    try {
      sessionStorage.setItem('mehfil_in_apk', '1');
    } catch {}
    const ref = (params.get('ref') || '').replace(/\D/g, '').slice(0, 10);
    return { active: false, inviteRef: ref };
  }

  const active =
    path === '/download' ||
    path === '/download/' ||
    pageParam === 'download' ||
    params.get('download') === '1';

  const ref = (params.get('ref') || '').replace(/\D/g, '').slice(0, 10);
  if (ref) {
    try {
      localStorage.setItem('mehfil_pending_ref_v1', ref);
    } catch {
      // ignore storage failure
    }
  }
  return { active, inviteRef: ref };
}

const AppContent: React.FC = () => {
  const { activeTab, subPage, openSubPage, goBack, user, firebaseUser, toast, activeEntryPreview, clearEntryPreview } = useApp();
  const isVerifiedOwner = isVerifiedOwnerIdentity(
    firebaseUser?.email,
    user.userId,
    firebaseUser?.emailVerified
  );
  const [downloadRouteState, setDownloadRouteState] = React.useState(() => isDownloadUrlActive());

  React.useEffect(() => {
    const syncRoute = () => setDownloadRouteState(isDownloadUrlActive());
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  const handleOpenAppFromDownload = () => {
    const ref = downloadRouteState.inviteRef;
    const nextUrl = ref ? `/?ref=${encodeURIComponent(ref)}` : '/';
    window.history.pushState({}, '', nextUrl);
    setDownloadRouteState({ active: false, inviteRef: ref });
    openSubPage('none');
  };

  if (downloadRouteState.active) {
    return (
      <>
        <ApkDownloadPage
          onOpenApp={handleOpenAppFromDownload}
          inviteRef={downloadRouteState.inviteRef || undefined}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] px-4 py-2.5 rounded-xl bg-slate-900/95 text-white text-xs font-medium shadow-lg border border-slate-700/50 whitespace-nowrap"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  if (!user.isAuthenticated || !user.profileCompleted) {
    return (
      <>
        <AuthFlowScreen />
        <AppUpdateModal />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] px-4 py-2.5 rounded-xl bg-slate-900/95 text-white text-xs font-medium shadow-lg border border-slate-700/50 whitespace-nowrap"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  const renderSubPage = () => {
    switch (subPage) {
      case 'wallet':
        return <WalletPage />;
      case 'buy-coins':
        return <BuyCoinsPage />;
      case 'sell-coins':
        return <SellCoinsPage />;
      case 'owner-panel':
        return isVerifiedOwner ? <OwnerAdminPanel /> : null;
      case 'earn-cash':
        return <EarnCashPage />;
      case 'invite-friends':
        return <InviteFriendsPage />;
      case 'svip':
        return <SvipPage />;
      case 'gold-mine':
        return <GoldMinePage />;
      case 'triple-seven':
        return <TripleSevenSlotGame onClose={goBack} />;
      case 'medal':
        return <MedalPage />;
      case 'level':
        return <LevelPage />;
      case 'cp-friend':
        return <CpFriendPage />;
      case 'family':
        return <FamilyPage />;
      case 'family-ranking':
        return <FamilyRankingPage />;
      case 'store':
        return <StorePage />;
      case 'frame-shop':
        return <LuxuryShopView initialTab="frame" />;
      case 'vehicle-shop':
        return <LuxuryShopView initialTab="vehicle" />;
      case 'entry-shop':
        return <LuxuryShopView initialTab="entry" />;
      case 'my-items':
        return <MyItemsPage />;
      case 'language':
        return <LanguagePage />;
      case 'help-feedback':
        return <HelpFeedbackPage />;
      case 'settings':
        return <SettingsPage />;
      case 'ranking':
      case 'leaderboard':
        return <LeaderboardPage />;
      case 'agency':
        return <AgencyPage />;
      case 'host-verification':
        return <HostVerificationModal />;
      case 'coin-seller':
        return <CoinSellerPanel />;
      case 'rocket-game':
        return <RocketGamePage />;
      case 'download-apk':
        return <ApkDownloadPage onOpenApp={() => openSubPage('none')} />;
      case 'gift-gallery':
        return <GiftGalleryPage />;
      default:
        return null;
    }
  };

  const subPageView = renderSubPage();

  return (
    <AppShell>
      {subPageView ? (
        subPageView
      ) : activeTab === 'home' ? (
        <HomePage />
      ) : activeTab === 'message' ? (
        <MessagePage />
      ) : (
        <MePage />
      )}
      <DailyRewardModal />
      <WelcomeGiftModal />
      <HostVerificationModal />
      <LiveRoomModal />
      <UserProfileModal />
      <AppUpdateModal />
      <GrandEntryOverlay
        open={Boolean(activeEntryPreview)}
        userName={user.nickname.trim() || 'Mehfil VIP'}
        userId={user.userId}
        avatarUrl={user.avatarUrl}
        frameId={user.equippedFrame}
        vehicleId={user.equippedVehicle}
        entryItem={activeEntryPreview}
        level={user.level}
        isOwner={user.isOwner}
        isOfficial={user.isOfficial}
        onClose={clearEntryPreview}
      />
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
