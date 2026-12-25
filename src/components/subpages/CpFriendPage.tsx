import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Car,
  Frame,
  Heart,
  Image,
  MessageSquare,
  Mic,
  Radio,
  Sparkles,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CP_PRIVILEGES } from '../../data/mehfilData';
import { SubPageHeader } from './SubPageHeader';

export const CpFriendPage: React.FC = () => {
  const {
    user,
    notifications,
    sendCpInvite,
    sendFriendInvite,
    acceptCpOrFriendRequest,
    unbindCp,
    removeFriendSlot,
  } = useApp();
  const [tab, setTab] = useState<'cp' | 'friend' | 'rules'>('cp');
  const [showInviteModal, setShowInviteModal] = useState<'cp' | 'friend' | null>(null);
  const [inviteId, setInviteId] = useState('');

  const incomingRequests = notifications.filter(
    (n) =>
      !n.read &&
      n.type === 'friend' &&
      (n.title.includes('Proposal') || n.title.includes('Friend Request'))
  );
  const friendsList = user.friendsList || [];

  const friendPerks = [
    { title: 'Broadcast', desc: 'Friend arrival announcement in voice rooms', icon: <Radio className="w-4 h-4" /> },
    { title: 'Friend Background', desc: 'Matching teal friend card wallpaper', icon: <Image className="w-4 h-4" /> },
    { title: 'Seat Effects', desc: 'Synchronized glow when seated together', icon: <Sparkles className="w-4 h-4" /> },
    { title: 'Icon and Medal', desc: 'Exclusive Best Friend badge & medal', icon: <Award className="w-4 h-4" /> },
    { title: 'Friend Frame', desc: 'Signature dual-tone avatar border', icon: <Frame className="w-4 h-4" /> },
  ];

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showInviteModal === 'cp') {
      sendCpInvite(inviteId);
    } else {
      sendFriendInvite(inviteId);
    }
    setInviteId('');
    setShowInviteModal(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader
        title="CP & Friend"
        rightAction={
          <button
            onClick={() => setTab('rules')}
            className="min-h-[40px] px-3 rounded-xl bg-teal-50 text-teal-700 text-xs font-semibold flex items-center gap-1"
          >
            <BookOpen className="w-4 h-4" />
            <span>Rules</span>
          </button>
        }
      />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {/* Incoming CP & Friend Requests */}
        {incomingRequests.length > 0 && (
          <div className="rounded-2xl bg-white border border-rose-200 p-4 space-y-2.5 shadow-xs">
            <div className="text-xs font-bold text-rose-700 uppercase tracking-wider">
              Incoming Requests ({incomingRequests.length})
            </div>
            {incomingRequests.map((req) => {
              const isCpReq = req.title.includes('Proposal');
              return (
                <div
                  key={req.id}
                  className="rounded-xl bg-rose-50/70 border border-rose-100 p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">{req.title}</div>
                    <div className="text-[11px] text-slate-600 truncate">{req.body}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      acceptCpOrFriendRequest(
                        req.id,
                        isCpReq ? 'cp' : 'friend',
                        req.senderUid || '',
                        req.senderName || 'User'
                      )
                    }
                    className="min-h-[36px] px-3.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shrink-0"
                  >
                    Accept
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Tabs: CP / Friend / Rules */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl max-w-md">
          {(
            [
              { id: 'cp', label: 'CP' },
              { id: 'friend', label: 'Friend' },
              { id: 'rules', label: 'Rules' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors ${
                tab === t.id ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'cp' && (
          <div className="space-y-6">
            {/* Pink Hearts on Golden Stage */}
            <div className="rounded-3xl bg-gradient-to-b from-amber-300 via-amber-500 to-yellow-700 p-6 text-center text-white shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-center gap-2 mb-3">
                <Heart className="w-5 h-5 text-pink-500 fill-pink-500" />
                <Heart className="w-7 h-7 text-pink-400 fill-pink-400" />
                <Heart className="w-5 h-5 text-pink-500 fill-pink-500" />
              </div>

              <div className="flex items-center justify-center gap-5 my-4">
                <div className="flex flex-col items-center gap-1.5">
                  <div className="w-16 h-16 rounded-full bg-white/90 border-2 border-pink-300 overflow-hidden flex items-center justify-center">
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.nickname || 'You'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-7 h-7 text-slate-400" />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-amber-50">
                    {user.nickname || 'You'}
                  </span>
                </div>

                <div className="w-10 h-10 rounded-full bg-pink-500/90 border border-pink-200 flex items-center justify-center shadow-sm">
                  <Heart className="w-5 h-5 text-white fill-white" />
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  {user.cpPartner ? (
                    <div className="w-16 h-16 rounded-full bg-pink-500/90 border-2 border-white flex items-center justify-center font-display font-bold text-lg text-white">
                      {user.cpPartner.slice(0, 1).toUpperCase()}
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-white/25 border-2 border-dashed border-white/70 flex items-center justify-center">
                      <UserPlus className="w-6 h-6 text-white" />
                    </div>
                  )}
                  <span className="text-xs font-semibold text-amber-100 max-w-[110px] truncate">
                    {user.cpPartner || 'Empty'}
                  </span>
                </div>
              </div>

              <h2 className="font-display text-lg font-bold text-white">
                {user.cpPartner ? `Paired with ${user.cpPartner}` : "You don't have CP yet"}
              </h2>
              <p className="text-xs text-amber-100 mt-1">
                {user.cpPartner
                  ? 'Golden CP stage unlocked! Send gifts or chat together to grow CP EXP.'
                  : 'Invite a close partner to unlock the golden CP stage and couple privileges.'}
              </p>

              {user.cpPartner ? (
                <button
                  onClick={unbindCp}
                  className="mt-4 min-h-[44px] px-7 rounded-xl bg-white/15 hover:bg-rose-500/40 border border-white/40 text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <X className="w-4 h-4" />
                  <span>Unbind CP</span>
                </button>
              ) : (
                <button
                  onClick={() => setShowInviteModal('cp')}
                  className="mt-4 min-h-[44px] px-7 rounded-xl bg-white hover:bg-pink-50 text-amber-900 font-bold text-xs inline-flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Heart className="w-4 h-4 text-pink-500 fill-pink-500" />
                  <span>Invite</span>
                </button>
              )}
            </div>

            {/* Privileges Lv1 to Lv15 */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Privileges Lv1 to Lv15
                </h3>
                <span className="text-xs text-slate-500">12 Couple Perks</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CP_PRIVILEGES.map((priv) => (
                  <div
                    key={priv.title}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex items-start gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-500 font-display font-bold text-xs flex items-center justify-center shrink-0">
                      Lv{priv.level}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900">{priv.title}</div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{priv.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Ring Gallery */}
            <section className="rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-2">
              <h3 className="font-display font-bold text-sm text-slate-900">Ring Gallery</h3>
              <div className="py-4 space-y-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                </div>
                <div className="text-sm font-semibold text-slate-700">
                  {user.cpPartner ? 'Active CP Bond Ring' : "You don't have any rings yet"}
                </div>
                <p className="text-xs text-slate-500">
                  Send a CP Ring gift to propose and unlock commemorative rings in your gallery.
                </p>
              </div>
            </section>
          </div>
        )}

        {tab === 'friend' && (
          <div className="space-y-5">
            <div className="rounded-3xl bg-gradient-to-br from-teal-600 to-emerald-800 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-teal-100">Best Friend Slots</div>
                <h2 className="font-display text-2xl font-extrabold tabular-nums">
                  Friend {friendsList.length}/9
                </h2>
                <div className="text-xs text-teal-100 tabular-nums flex items-center gap-3">
                  <span>{user.friendsDays} Days</span>
                  <span aria-hidden="true">·</span>
                  <span>{user.friendsProgress} Progress</span>
                </div>
              </div>
              <button
                onClick={() => setShowInviteModal('friend')}
                className="min-h-[44px] px-6 rounded-xl bg-white text-teal-800 hover:bg-teal-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>Invite</span>
              </button>
            </div>

            {/* Friend Slots */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <div className="grid grid-cols-3 sm:grid-cols-9 gap-3">
                {Array.from({ length: 9 }).map((_, idx) => {
                  const friend = friendsList[idx];
                  if (friend) {
                    return (
                      <div key={friend.userId} className="relative flex flex-col items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => removeFriendSlot(friend.userId)}
                          title={`Remove ${friend.name}`}
                          className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="w-12 h-12 rounded-full border-2 border-teal-500 bg-teal-50 overflow-hidden flex items-center justify-center font-bold text-sm text-teal-700">
                          {friend.avatar ? (
                            <img
                              src={friend.avatar}
                              alt={friend.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            friend.name.slice(0, 1).toUpperCase()
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-800 truncate max-w-full">
                          {friend.name}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <button
                      key={idx}
                      onClick={() => setShowInviteModal('friend')}
                      className="flex flex-col items-center gap-1.5 group"
                    >
                      <div className="w-12 h-12 rounded-full border-2 border-dashed border-slate-300 group-hover:border-teal-500 bg-slate-50 flex items-center justify-center transition-colors">
                        <UserPlus className="w-4 h-4 text-slate-400 group-hover:text-teal-600" />
                      </div>
                      <span className="text-[11px] text-slate-500">Slot {idx + 1}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Friend Perks */}
            <section className="space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900">Friend Privileges</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {friendPerks.map((perk) => (
                  <div
                    key={perk.title}
                    className="rounded-2xl bg-white border border-slate-200 p-4 flex items-start gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                      {perk.icon}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900">{perk.title}</div>
                      <p className="text-xs text-slate-500 mt-0.5">{perk.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === 'rules' && (
          <div className="space-y-3 max-w-2xl">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1.5">
              <h3 className="font-display font-bold text-sm text-teal-800">How to become CP</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Send a CP Ring or tap Invite on the CP page and enter your partner's Mehfil Life ID. Once the other user accepts within 24 hours, your CP relationship activates immediately.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1.5">
              <h3 className="font-display font-bold text-sm text-teal-800">How to improve CP level</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Earn CP EXP together through gifting and voice time: <strong className="text-slate-900">1 coin = 1 Exp</strong> when gifting each other, and <strong className="text-slate-900">5 minutes on mic together = 120 Exp (max 12,000 Exp per day)</strong>.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1.5">
              <h3 className="font-display font-bold text-sm text-teal-800">How to unbind CP</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Open the CP page settings and choose Unbind CP. Mutual unbinding takes effect right away; unilateral unbinding enters a brief cooling period before resetting CP slots.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1.5">
              <h3 className="font-display font-bold text-sm text-teal-800">
                How to get Relationship Privileges
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                As your CP or Friend level increases from Lv1 up to Lv15, Room Emoji, Room Profile, Personal Profile, Broadcast, Frames, Themes, Chat Bubbles, Seat Effects, Vehicles, Backgrounds, and Mic Effects unlock automatically.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleInviteSubmit}
            className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">
                {showInviteModal === 'cp' ? 'Send CP Invitation' : 'Invite Friend'}
              </h3>
              <button
                type="button"
                onClick={() => setShowInviteModal(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Target User ID</label>
              <input
                type="text"
                required
                value={inviteId}
                onChange={(e) => setInviteId(e.target.value)}
                placeholder="Enter Mehfil Life ID"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
            >
              Send Invitation
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
