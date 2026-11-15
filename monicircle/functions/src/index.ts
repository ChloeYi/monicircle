import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';

admin.initializeApp();
const db = admin.firestore();

// ─── Localized messages (Korean / English) ───────────────────────────────────
// Each user's language is stored on users/{uid}.language ('ko' | 'en'). Default: ko.

type Lang = 'ko' | 'en';
type Msg = { title: string; body: string };
type Builder = (lang: Lang) => Msg;

const tpl = {
  proofSubmitted: (group: string, name: string): Builder => (l) =>
    l === 'en'
      ? { title: `[${group}] Payment proof submitted`, body: `${name} submitted a payment proof. Please review and approve.` }
      : { title: `[${group}] 납입 증빙 제출`, body: `${name}님이 납입 증빙을 제출했습니다. 확인 후 승인해주세요.` },

  approved: (group: string, round: number): Builder => (l) =>
    l === 'en'
      ? { title: `[${group}] Payment approved ✓`, body: `Your round ${round} payment was approved.` }
      : { title: `[${group}] 납입 승인 ✓`, body: `${round}회차 납입이 승인되었습니다.` },

  rejected: (group: string, round: number): Builder => (l) =>
    l === 'en'
      ? { title: `[${group}] Payment rejected`, body: `Your round ${round} payment was rejected. Please upload the proof again.` }
      : { title: `[${group}] 납입 거절`, body: `${round}회차 납입이 거절되었습니다. 다시 업로드해주세요.` },

  orderLocked: (group: string): Builder => (l) =>
    l === 'en'
      ? { title: `[${group}] Payout order confirmed`, body: 'The payout order is set. Check your turn in the app.' }
      : { title: `[${group}] 순번 확정`, body: '순번이 확정되었습니다. 앱에서 내 순번을 확인하세요.' },

  dueReminder: (group: string, round: number, daysLeft: number, amount?: number): Builder => (l) => {
    const money = amount != null ? `₩${amount.toLocaleString()}` : '';
    return l === 'en'
      ? {
          title: `[${group}] Payment due`,
          body: `Round ${round} payment is due ${daysLeft === 0 ? 'today' : `in ${daysLeft} days`}. Send ${money} and upload your proof.`,
        }
      : {
          title: `[${group}] 납입 알림`,
          body: `${round}회차 납입일이 ${daysLeft === 0 ? '오늘' : `${daysLeft}일 후`}입니다. ${money} 납입 후 증빙을 업로드해주세요.`,
        };
  },

  payout: (group: string, round: number): Builder => (l) =>
    l === 'en'
      ? { title: `[${group}] It's your payout turn 🎉`, body: `Round ${round} is your turn to receive the pot. Check that members' payments have arrived.` }
      : { title: `[${group}] 이번 회차 수령 순번이에요 🎉`, body: `${round}회차 수령 순번입니다. 멤버들의 입금을 확인해 보세요.` },

  unpaid: (group: string, round: number): Builder => (l) =>
    l === 'en'
      ? { title: `[${group}] Payment not received`, body: `Round ${round} payment has not been confirmed yet. Please pay and upload your proof.` }
      : { title: `[${group}] 미납 안내`, body: `${round}회차 납입이 확인되지 않았습니다. 납입 후 증빙을 업로드해주세요.` },

  unpaidOrganizer: (group: string, round: number): Builder => (l) =>
    l === 'en'
      ? { title: `[${group}] Unpaid members`, body: `Some members have not paid for round ${round}.` }
      : { title: `[${group}] 미납 멤버 있음`, body: `${round}회차 납입이 확인되지 않은 멤버가 있습니다.` },
};

// ─── Expo Push API helper ────────────────────────────────────────────────────

async function sendPush(token: string, title: string, body: string): Promise<void> {
  if (!token.startsWith('ExponentPushToken')) return;
  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: token, title, body, sound: 'default' }),
  });
}

async function sendToUser(userId: string, build: Builder): Promise<void> {
  const userDoc = await db.collection('users').doc(userId).get();
  const data = userDoc.data();
  const token = data?.expoPushToken;
  if (!token) return;
  const lang: Lang = data?.language === 'en' ? 'en' : 'ko';
  const { title, body } = build(lang);
  await sendPush(token, title, body);
}

async function approvedMemberIds(groupId: string): Promise<string[]> {
  const members = await db.collection('groups').doc(groupId)
    .collection('members').where('status', '==', 'approved').get();
  return members.docs.map((m) => m.data().userId as string);
}

async function sendToGroup(groupId: string, build: Builder): Promise<void> {
  for (const userId of await approvedMemberIds(groupId)) {
    await sendToUser(userId, build);
  }
}

function daysFromNow(date: admin.firestore.Timestamp): number {
  const now = new Date();
  const due = date.toDate();
  return Math.round((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

// ─── 1. Proof submitted → notify organizer (so they know to approve) ─────────

export const onProofSubmitted = onDocumentCreated(
  'groups/{groupId}/proofs/{proofId}',
  async (event) => {
    const { groupId } = event.params;
    const data = event.data?.data();
    if (!data) return;

    const group = (await db.collection('groups').doc(groupId).get()).data();
    if (!group) return;

    await sendToUser(group.gyejuId, tpl.proofSubmitted(group.title, data.userName));
  }
);

// ─── 2. Proof approved/rejected → notify the member ──────────────────────────

export const onProofStatusChanged = onDocumentUpdated(
  'groups/{groupId}/proofs/{proofId}',
  async (event) => {
    const { groupId } = event.params;
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;
    if (before.status === after.status) return;

    const group = (await db.collection('groups').doc(groupId).get()).data();
    if (!group) return;

    if (after.status === 'approved') {
      await sendToUser(after.userId, tpl.approved(group.title, after.round));
    } else if (after.status === 'rejected') {
      await sendToUser(after.userId, tpl.rejected(group.title, after.round));
    }
  }
);

// ─── Rotation order locked → notify all members ──────────────────────────────

export const onOrderLocked = onDocumentUpdated(
  'groups/{groupId}',
  async (event) => {
    const { groupId } = event.params;
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;
    if (before.orderLocked || !after.orderLocked) return;

    await sendToGroup(groupId, tpl.orderLocked(after.title));
  }
);

// ─── Daily (09:00 KST-ish, runs at 00:00 KST): reminders, payout, overdue ────
//  - Reminder: 3 days before and on due date, only to members who haven't
//    submitted proof yet.
//  - Payout: on due date, to this round's recipient.
//  - Overdue: 1 day after due date, to unpaid members (+ one note to organizer).
//  Spending-vote notifications were removed with the shared-fund feature.

export const dailyNotifications = onSchedule(
  { schedule: '0 0 * * *', timeZone: 'Asia/Seoul', region: 'asia-northeast3' },
  async () => {
    const groupsSnap = await db.collection('groups').where('status', '==', 'active').get();

    for (const groupDoc of groupsSnap.docs) {
      const group = groupDoc.data();
      const groupId = groupDoc.id;

      const roundsSnap = await db.collection('groups').doc(groupId)
        .collection('rounds').where('status', '==', 'active').get();

      for (const roundDoc of roundsSnap.docs) {
        const round = roundDoc.data();
        if (!round.dueDate) continue;

        const daysLeft = daysFromNow(round.dueDate);
        if (![3, 0, -1].includes(daysLeft)) continue;

        // Members who already submitted proof (pending or approved) are not nagged.
        const proofsSnap = await db.collection('groups').doc(groupId)
          .collection('proofs')
          .where('round', '==', round.roundNumber)
          .get();
        const submittedIds = new Set(
          proofsSnap.docs
            .filter((p) => ['pending', 'approved'].includes(p.data().status))
            .map((p) => p.data().userId as string)
        );

        const unpaidIds = (await approvedMemberIds(groupId)).filter((id) => !submittedIds.has(id));

        if (daysLeft === 3 || daysLeft === 0) {
          for (const userId of unpaidIds) {
            await sendToUser(
              userId,
              tpl.dueReminder(group.title, round.roundNumber, daysLeft, group.contributionAmount)
            );
          }
        }

        if (daysLeft === 0 && round.recipientId) {
          await sendToUser(round.recipientId, tpl.payout(group.title, round.roundNumber));
        }

        if (daysLeft === -1 && unpaidIds.length > 0) {
          for (const userId of unpaidIds) {
            await sendToUser(userId, tpl.unpaid(group.title, round.roundNumber));
          }
          await sendToUser(group.gyejuId, tpl.unpaidOrganizer(group.title, round.roundNumber));
        }
      }
    }
  }
);
