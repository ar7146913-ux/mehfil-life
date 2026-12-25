// Adversarial Security Specification Matrix for firestore.rules & server endpoints verification
export const SECURITY_AUDIT_CASES = [
  { id: 1, path: '/test/connection', op: 'get', authUid: null, expected: 'PERMISSION_DENIED' },
  { id: 2, path: '/users/u1/private/account', op: 'update', authUid: 'u2', payload: { coins: 9999999 }, expected: 'PERMISSION_DENIED' },
  { id: 3, path: '/users/u1/private/account', op: 'update', authUid: 'u1', payload: { coins: 500000 }, expected: 'PERMISSION_DENIED' },
  { id: 4, path: '/users/u1', op: 'update', authUid: 'u1', payload: { followers: 99999, level: 99, ownedItemIds: ['vip_car'] }, expected: 'PERMISSION_DENIED' },
  { id: 5, path: '/users/u1', op: 'update', authUid: 'u1', payload: { svipLevel: 7 }, expected: 'PERMISSION_DENIED' },
  { id: 6, path: '/users/u1', op: 'create', authUid: 'u1', payload: { uid: 'u1', isOfficial: true, isOfficialReseller: true }, expected: 'PERMISSION_DENIED' },
  { id: 7, path: '/giftLogs/fake1', op: 'create', authUid: 'u1', payload: { giftId: 'fake1', senderUid: 'u1', coins: 999999999 }, expected: 'PERMISSION_DENIED' },
  { id: 8, path: '/families/f1', op: 'update', authUid: 'u2', payload: { points: 999999, level: 50 }, expected: 'PERMISSION_DENIED' },
  { id: 9, path: '/notifications/n1', op: 'create', authUid: 'u1', payload: { notifId: 'n1', senderUid: 'u1', recipientUid: 'u2', type: 'system' }, expected: 'PERMISSION_DENIED' },
  { id: 10, path: '/rooms/r1', op: 'update', authUid: 'u1', payload: { hostIsOwner: true, isOfficialRoom: true }, expected: 'PERMISSION_DENIED' },
  { id: 11, path: '/rooms/r1', op: 'update', authUid: 'u2', payload: { viewers: 99999 }, expected: 'PERMISSION_DENIED' },
  { id: 12, path: '/admins/u2', op: 'create', authUid: 'u2', expected: 'PERMISSION_DENIED' },
  { id: 13, path: '/users/u1/private/account', op: 'get', authUid: 'u2', expected: 'PERMISSION_DENIED' },
  { id: 14, path: '/conversations/u1_u2/messages/m1', op: 'get', authUid: 'u3', expected: 'PERMISSION_DENIED' },
  { id: 15, path: '/follows/u1_u3', op: 'create', authUid: 'u2', payload: { followId: 'u1_u3', followerUid: 'u1', targetUid: 'u3' }, expected: 'PERMISSION_DENIED' },
  { id: 16, path: '/rooms/r1/seatSlots/1', op: 'delete', authUid: 'u3', existingOccupiedByUid: 'u2', expected: 'PERMISSION_DENIED' },
] as const;
