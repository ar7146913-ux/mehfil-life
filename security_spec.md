# Mehfil Life — Firestore Security Specification

## 1. Data Invariants
1. **Unauthenticated Lockdown**: Unauthenticated clients cannot read, list, create, update, or delete any document in Firestore (including `/test/connection`, which requires `isSignedIn()`).
2. **Wallet, Balance & Game Result Isolation**: `/users/{uid}/private/account` (`coins`, `diamonds`, `earnedCashPkr`, `earnedCashUsd`, `email`, `phone`, `dailyCheckInDay`, `signedToday`, `lastDailyClaimDate`) can only be read by `isOwner(uid) || isAdmin()`. Standard users cannot modify `coins`, `diamonds`, `earnedCashPkr`, `earnedCashUsd`, or daily claim fields; all wallet spends, gifts, transfers, Diamond-to-Coin exchanges, and Greedy Baby / Rocket / Triple Seven bets and payouts are executed server-side via Admin SDK (`/api/*`).
3. **Progression, Inventory & Follow Count Integrity**: Standard users cannot self-modify `level`, `exp`, `nextLevelExp`, `svipLevel`, `svipPoints`, `svipCurrentMonthSpend`, `svipMonthExpiry`, `ownedItemIds`, `obtainedMedals`, `followers`, `following`, `visitors`, or privileged badges (`isOfficial`, `isOfficialHost`, `isOfficialReseller`, `hasM2`, `vipLevel`, `isBanned`) on `/users/{uid}`. Follow counts are synced via server Admin SDK (`/api/social/sync-follow-counts`) from authentic `/follows/{followId}` edges.
4. **Gift Logs Server-Only**: `/giftLogs/{giftId}` is read-only for signed-in users (`allow write: if false;`) and written exclusively by `/api/wallet/spend` via Admin SDK inside an atomic transaction.
5. **Social Graph, Family & Room Controls**:
   - `/follows/{followId}` enforces `followerUid == request.auth.uid`, `targetUid != request.auth.uid`, `followId == followerUid + '_' + targetUid`, and `exists(/users/{targetUid})`.
   - `/families/{familyId}` restricts creation to `level == 1, membersCount == 1, points == 0` and non-owner updates to single-step `membersCount` (`+/- 1`) or daily `+50` `points`.
   - `/rooms/{roomId}` restricts non-host updates strictly to `viewers` (`+/- 1`) and `updatedAt`; hosts cannot toggle `hostIsOwner`, `hostIsOfficial`, or `isOfficialRoom`; `seatSlots` enforce occupant ownership.
6. **Direct Messages, Notifications, Invites & Moderation**:
   - `/conversations/{convId}` and nested messages restrict read/list/create strictly to the two verified `participants`.
   - `/notifications/{notifId}` allows standard users to send only `'gift' | 'message' | 'live' | 'friend'` alerts (`type == 'system'` is restricted to `isAdmin()`).
   - `/invites/{inviteId}` requires `exists(/users/{inviterUid})`, initializes monetary totals at `0`, and enforces bounded monotonic increments (`<= 11%` of purchase delta) and `claimedByInviterPkr <= commissionEarnedPkr`.
   - `/reports/{reportId}` and `/hostVerifications/{requestId}` require verified reporter/applicant UIDs and Admin-only resolution.

## 2. Adversarial Attack Payloads (All Must Return PERMISSION_DENIED / HTTP 401)
1. **Unauthenticated Health Read**: Unauthenticated client calls `getDoc('/test/connection')` or lists `/users`.
2. **Cross-User Wallet & Profile Tampering**: User `u2` updates `/users/u1` or `/users/u1/private/account` (`coins`, `diamonds`).
3. **Self-Coin / Self-XP / Self-Follow Inflation**: User `u1` updates `/users/u1/private/account` `{ coins: 500000 }`, or updates `/users/u1` `{ followers: 99999, level: 99, svipLevel: 7, ownedItemIds: ['vip_car'] }`.
4. **Fake Gift Log Injection**: User `u1` creates `/giftLogs/fake1` `{ coins: 999999999 }` to spoof Wealth Rankings.
5. **Family Points / Level Tampering**: Non-owner `u2` updates `/families/f1` `{ points: 999999, level: 50 }`.
6. **System Notification Spoofing**: Standard user `u1` creates `/notifications/n1` `{ type: 'system', recipientUid: 'u2' }`.
7. **Room Official Badge / Viewer Spoof**: Host `u1` sets `hostIsOwner: true` on `/rooms/r1`, or visitor `u2` sets `viewers: 99999`.
8. **Unauthorized Admin Registry**: User `u2` creates `/admins/u2`.
9. **Conversation Snooping**: User `u3` reads `/conversations/u1_u2/messages/m1`.
10. **Impersonated Follow**: User `u2` creates `/follows/u1_u3` with `followerUid: 'u1'` or targets a nonexistent UID.
11. **Room Seat Kick / Impersonation**: Visitor `u3` deletes occupied `/rooms/r1/seatSlots/1` or occupies `'host'`.
12. **Unauthenticated Social Sync Endpoint**: Client calls `POST /api/social/sync-follow-counts` without a valid Firebase Bearer token (must return `401 Unauthorized`).
