import {
  collection,
  collectionGroup,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { addLocalCircleId, getLocalCircleIds, removeLocalCircleId } from '../lib/localCircles';

export type GroupCategory = 'friends' | 'family' | 'church' | 'work' | 'study' | 'neighbor' | 'other';
export type GroupStatus = 'forming' | 'active' | 'complete';
export type GroupCycle = 'weekly' | 'monthly';

export interface GroupData {
  title: string;
  category: GroupCategory;
  isPublic: boolean;
  gyejuId: string;
  contributionAmount: number;
  cycle: GroupCycle;
  recipientsPerCycle: number;
  paymentDay: number;
  startDate: Date;
  finishDate?: Date;
  joinDeadline: Date;
  totalMembers: number;
  sharedFundAmount?: number;
  status: GroupStatus;
  orderLocked: boolean;
  /** Per-circle personalization: an emoji shown instead of the category icon. */
  emoji?: string;
  /** Per-circle personalization: a tone key (see constants/colors.ts Tones) used as the accent color. */
  color?: string;
}

export async function createGroup(data: Omit<GroupData, 'status' | 'orderLocked'>) {
  // Firestore rejects undefined outright ("Unsupported field value: undefined"), and
  // the optional fields here (emoji above all) arrive as undefined whenever the
  // organizer left them blank -- which killed circle creation entirely. Drop those
  // keys rather than writing them, so a blank optional field just means "absent".
  const defined = Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined)
  );
  const ref = await addDoc(collection(db, 'groups'), {
    ...defined,
    startDate: data.startDate,
    finishDate: data.finishDate ?? null,
    joinDeadline: data.joinDeadline,
    status: 'forming',
    orderLocked: false,
    createdAt: serverTimestamp(),
  });
  // Keyed by userId, not an auto id: the security rules check
  // exists(.../members/$(request.auth.uid)) to decide whether someone may
  // read the circle, and one person can only hold one membership anyway.
  await setDoc(doc(db, 'groups', ref.id, 'members', data.gyejuId), {
    userId: data.gyejuId,
    turnNumber: null,
    requestedTurn: null,
    status: 'approved',
    joinedAt: serverTimestamp(),
    paymentMethod: 'bank',
    paymentInfo: '',
  });
  // See lib/localCircles.ts: a device-side safety net in case the (possibly
  // anonymous) auth identity that created this circle is later lost.
  await addLocalCircleId(ref.id);
  return ref.id;
}

export async function getGroup(groupId: string) {
  const snap = await getDoc(doc(db, 'groups', groupId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function getOwnedGroupCount(userId: string): Promise<number> {
  const gyejuQuery = query(collection(db, 'groups'), where('gyejuId', '==', userId));
  const snap = await getDocs(gyejuQuery);
  return snap.size;
}

export async function getUserGroups(userId: string) {
  const gyejuQuery = query(collection(db, 'groups'), where('gyejuId', '==', userId));
  const gyejuSnap = await getDocs(gyejuQuery);
  const gyejuGroups = gyejuSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  // Also fetch groups where user is an approved member (not gyeju).
  // This collection-group query needs its own composite index AND a
  // recursive-wildcard security rule (match /{path=**}/members/{id}).
  // If either is missing Firestore throws -- which must not take the
  // groups the user owns down with it, or the home list renders empty.
  let memberGroupIds: string[] = [];
  try {
    const memberQuery = query(
      collectionGroup(db, 'members'),
      where('userId', '==', userId),
      where('status', '==', 'approved')
    );
    const memberSnap = await getDocs(memberQuery);
    memberGroupIds = memberSnap.docs
      .map((d) => d.ref.parent.parent?.id)
      .filter((id): id is string => !!id);
  } catch (e) {
    console.warn('[getUserGroups] member lookup failed; showing owned circles only', e);
  }

  const gyejuIds = new Set(gyejuGroups.map((g: any) => g.id));
  const memberGroupDocs = await Promise.all(
    memberGroupIds.filter((id) => !gyejuIds.has(id)).map((id) => getGroup(id))
  );

  const found = [...gyejuGroups, ...memberGroupDocs.filter(Boolean)] as any[];

  // 안전망: 이 uid 쿼리로 못 찾은, 기기에 직접 적어 둔 서클 id 도 합친다.
  // 익명 로그인 uid 가 (재설치 등으로) 바뀌어도 이 기기가 만들었거나
  // 참여 신청했던 서클은 My Circles 에서 사라지지 않는다. groups/{id} 는
  // 로그인만 되어 있으면 누구나 읽을 수 있어 getGroup 은 그대로 동작하지만,
  // 승인/결제 같은 쓰기는 여전히 그 서클의 실제 멤버 uid 로만 가능하다.
  const foundIds = new Set(found.map((g) => g.id));
  const localIds = await getLocalCircleIds();
  const missingIds = localIds.filter((id) => !foundIds.has(id));
  if (missingIds.length > 0) {
    const recovered = await Promise.all(
      missingIds.map(async (id) => {
        const group = await getGroup(id);
        if (!group) await removeLocalCircleId(id); // 삭제된 서클은 목록에서 정리
        return group;
      })
    );
    found.push(...recovered.filter(Boolean));
  }

  return found;
}

export async function requestJoinGroup(
  groupId: string,
  userId: string,
  paymentMethod: string,
  paymentInfo: string
) {
  // Keyed by userId; see createGroup for why.
  await setDoc(doc(db, 'groups', groupId, 'members', userId), {
    userId,
    turnNumber: null,
    requestedTurn: null,
    status: 'pending',
    joinedAt: serverTimestamp(),
    paymentMethod,
    paymentInfo,
  });
  // Safety net; see createGroup/lib/localCircles.ts.
  await addLocalCircleId(groupId);
}

export async function requestTurnSlot(
  groupId: string,
  memberId: string,
  requestedTurn: number
) {
  await updateDoc(doc(db, 'groups', groupId, 'members', memberId), { requestedTurn });
}

export async function getMemberRecord(groupId: string, userId: string) {
  // Member documents are keyed by userId, so this is a direct read rather
  // than a collection query -- which matters before you are a member, when
  // the rules let you read your own row but not list the subcollection.
  const snap = await getDoc(doc(db, 'groups', groupId, 'members', userId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as any;
}

export async function getSharedFundBalance(groupId: string): Promise<number> {
  const snap = await getDocs(collection(db, 'groups', groupId, 'spending'));
  const approved = snap.docs
    .map((d) => d.data())
    .filter((d) => d.status === 'approved')
    .reduce((sum, d) => sum + (d.amount ?? 0), 0);
  return approved;
}

export async function getPublicGroups() {
  const q = query(
    collection(db, 'groups'),
    where('isPublic', '==', true),
    where('status', 'in', ['forming', 'active']),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function lockRotationOrder(groupId: string) {
  await updateDoc(doc(db, 'groups', groupId), { orderLocked: true });
}

export async function unlockRotationOrder(groupId: string) {
  await updateDoc(doc(db, 'groups', groupId), { orderLocked: false });
}

export async function getGroupMembers(groupId: string) {
  const snap = await getDocs(collection(db, 'groups', groupId, 'members'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getUserProfile(userId: string) {
  const snap = await getDoc(doc(db, 'users', userId));
  return snap.exists() ? snap.data() : null;
}

export async function getActiveRound(groupId: string) {
  const q = query(
    collection(db, 'groups', groupId, 'rounds'),
    where('status', '==', 'active'),
    orderBy('roundNumber', 'asc')
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() } as any;
}

export async function getRounds(groupId: string) {
  const q = query(
    collection(db, 'groups', groupId, 'rounds'),
    orderBy('roundNumber', 'asc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function subscribeGroup(
  groupId: string,
  callback: (data: any) => void
): Unsubscribe {
  return onSnapshot(doc(db, 'groups', groupId), (snap) => {
    if (snap.exists()) callback({ id: snap.id, ...snap.data() });
  });
}

export function subscribeRoundPayments(
  groupId: string,
  roundId: string,
  callback: (payments: any[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'groups', groupId, 'rounds', roundId, 'payments'),
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
  );
}

export async function approveMemberJoin(groupId: string, memberId: string) {
  await updateDoc(doc(db, 'groups', groupId, 'members', memberId), { status: 'approved' });
}

export async function rejectMemberJoin(groupId: string, memberId: string) {
  await updateDoc(doc(db, 'groups', groupId, 'members', memberId), { status: 'rejected' });
}

export async function assignTurnNumbers(
  groupId: string,
  assignments: { memberId: string; turnNumber: number }[]
) {
  await Promise.all(
    assignments.map(({ memberId, turnNumber }) =>
      updateDoc(doc(db, 'groups', groupId, 'members', memberId), { turnNumber })
    )
  );
}

export async function startGroup(groupId: string): Promise<void> {
  const groupSnap = await getDoc(doc(db, 'groups', groupId));
  const group = groupSnap.data();
  if (!group) throw new Error('Group not found');

  const membersSnap = await getDocs(
    query(collection(db, 'groups', groupId, 'members'), where('status', '==', 'approved'))
  );
  const members = membersSnap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
  const totalRounds = members.length;

  // Create one round per member, sorted by turnNumber
  const sorted = [...members].sort((a, b) => (a.turnNumber ?? 99) - (b.turnNumber ?? 99));
  const startDate: Date = group.startDate?.toDate?.() ?? new Date();

  // Member docs do not store a display name, so recipientName used to be
  // written as '' and every screen rendered the recipient as "-". Look the
  // name up from the user profile instead.
  const names = new Map<string, string>();
  await Promise.all(
    sorted.map(async (m: any) => {
      if (m.userName) { names.set(m.userId, m.userName); return; }
      try {
        const profile: any = await getUserProfile(m.userId);
        if (profile?.name) names.set(m.userId, profile.name);
      } catch {
        /* leave unset; the UI falls back to a placeholder */
      }
    })
  );

  for (let i = 0; i < sorted.length; i++) {
    const m = sorted[i];
    const dueDate = new Date(startDate);
    if (group.cycle === 'monthly') dueDate.setMonth(dueDate.getMonth() + i);
    else dueDate.setDate(dueDate.getDate() + i * 7);

    await addDoc(collection(db, 'groups', groupId, 'rounds'), {
      roundNumber: i + 1,
      recipientId: m.userId,
      recipientName: m.userName ?? names.get(m.userId) ?? '',
      dueDate: Timestamp.fromDate(dueDate),
      amount: group.contributionAmount * totalRounds,
      status: i === 0 ? 'active' : 'upcoming',
      createdAt: serverTimestamp(),
    });
  }

  await updateDoc(doc(db, 'groups', groupId), {
    status: 'active',
    orderLocked: true,
    startedAt: serverTimestamp(),
  });
}

export async function completeGroup(groupId: string) {
  await updateDoc(doc(db, 'groups', groupId), {
    status: 'complete',
    completedAt: serverTimestamp(),
  });
}

export async function restartGroup(
  originalGroupId: string,
  gyejuId: string
): Promise<string> {
  const original = await getGroup(originalGroupId);
  if (!original) throw new Error('Group not found');
  const g = original as any;
  const now = new Date();
  const ref = await addDoc(collection(db, 'groups'), {
    title: g.title,
    category: g.category,
    isPublic: g.isPublic,
    gyejuId,
    contributionAmount: g.contributionAmount,
    cycle: g.cycle,
    recipientsPerCycle: g.recipientsPerCycle,
    paymentDay: g.paymentDay,
    startDate: now,
    joinDeadline: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
    totalMembers: g.totalMembers,
    sharedFundAmount: g.sharedFundAmount ?? 0,
    status: 'forming',
    orderLocked: false,
    previousGroupId: originalGroupId,
    createdAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'groups', ref.id, 'members', gyejuId), {
    userId: gyejuId,
    turnNumber: null,
    requestedTurn: null,
    status: 'approved',
    joinedAt: serverTimestamp(),
    paymentMethod: 'bank',
    paymentInfo: '',
  });
  return ref.id;
}
