import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './config';
import { toCompressedDataUri } from '@/lib/imageData';

export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'overdue';

export async function submitPaymentProof(
  groupId: string,
  roundId: string,
  memberId: string,
  imageUri: string
) {
  // Cloud Storage 는 Blaze 요금제가 필요해 쓰지 않는다. 압축한 이미지를
  // data URI 로 만들어 문서에 직접 담는다. (lib/imageData.ts 참고)
  const proofImageUrl = await toCompressedDataUri(imageUri);

  return addDoc(collection(db, 'groups', groupId, 'rounds', roundId, 'payments'), {
    memberId,
    proofImageUrl,
    submittedAt: serverTimestamp(),
    status: 'pending',
    approvedBy: null,
    approvedAt: null,
    note: null,
  });
}

export async function approvePayment(
  groupId: string,
  roundId: string,
  paymentId: string,
  approverId: string
) {
  await updateDoc(doc(db, 'groups', groupId, 'rounds', roundId, 'payments', paymentId), {
    status: 'approved',
    approvedBy: approverId,
    approvedAt: serverTimestamp(),
  });
}

export async function rejectPayment(
  groupId: string,
  roundId: string,
  paymentId: string,
  approverId: string,
  note: string
) {
  await updateDoc(doc(db, 'groups', groupId, 'rounds', roundId, 'payments', paymentId), {
    status: 'rejected',
    approvedBy: approverId,
    approvedAt: serverTimestamp(),
    note,
  });
}

export async function getRoundPayments(groupId: string, roundId: string) {
  const snap = await getDocs(
    collection(db, 'groups', groupId, 'rounds', roundId, 'payments')
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
