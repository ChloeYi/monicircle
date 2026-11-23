import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  onSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { toCompressedDataUri } from '@/lib/imageData';

export type ProofStatus = 'pending' | 'approved' | 'rejected';

export type PaymentProof = {
  id: string;
  userId: string;
  userName: string;
  userInitials: string;
  method: string;
  amount: number;
  recipient: string;
  round: number;
  imageUrl: string;
  storagePath: string;
  submittedAt: any;
  status: ProofStatus;
};

export async function uploadProof({
  groupId,
  roundNumber,
  userId,
  userName,
  userInitials,
  method,
  amount,
  recipient,
  imageUri,
  preApproved = false,
}: {
  groupId: string;
  roundNumber: number;
  userId: string;
  userName: string;
  userInitials: string;
  method: string;
  amount: number;
  recipient: string;
  imageUri: string;
  /** The organizer approves everyone else's transfers; their own has no
   *  second party to confirm it, so it is filed as approved. */
  preApproved?: boolean;
}): Promise<void> {
  // Cloud Storage 는 Blaze 요금제가 필요해 쓰지 않는다. 압축한 이미지를
  // data URI 로 만들어 문서에 직접 담는다. (lib/imageData.ts 참고)
  const imageUrl = await toCompressedDataUri(imageUri);
  // 예전 문서와 모양을 맞추기 위해 남겨 둔다. 더는 Storage 경로가 없다.
  const storagePath = '';

  await addDoc(collection(db, 'groups', groupId, 'proofs'), {
    userId,
    userName,
    userInitials,
    method,
    amount,
    recipient,
    round: roundNumber,
    imageUrl,
    storagePath,
    submittedAt: serverTimestamp(),
    status: preApproved ? 'approved' : 'pending',
  });
}

/** 판정이 끝나면 이미지를 지워 Firestore 용량을 아낀다 (예전에 Storage 에서
 *  파일을 지우던 것과 같은 목적). storagePath 는 옛 호출부 호환을 위해 남겨 둔다. */
async function resolveProof(
  groupId: string,
  proofId: string,
  status: 'approved' | 'rejected',
): Promise<void> {
  await updateDoc(doc(db, 'groups', groupId, 'proofs', proofId), {
    status,
    imageUrl: '',
  });
}

export async function approveProof(groupId: string, proofId: string, _storagePath?: string): Promise<void> {
  await resolveProof(groupId, proofId, 'approved');
}

export async function rejectProof(groupId: string, proofId: string, _storagePath?: string): Promise<void> {
  await resolveProof(groupId, proofId, 'rejected');
}

/**
  * 그룹의 증빙 '전체'를 구독한다. 예전에는 status == 'pending' 만 넘겼는데,
  * 계 개요 화면은 이 목록에서 status === 'approved' 인 건을 골라 '납입 완료'를
  * 표시한다. 대기 건만 오니 승인된 건은 영원히 보이지 않았다(승인해도 현황이
  * '예정'에 머물렀다). 대기 건만 필요한 화면은 호출부에서 거른다.
  */
export function subscribeProofs(
  groupId: string,
  callback: (proofs: PaymentProof[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'groups', groupId, 'proofs'),
    orderBy('submittedAt', 'desc')
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as PaymentProof)));
  });
}

export async function getMyProofForRound(
  groupId: string,
  roundNumber: number,
  userId: string
): Promise<PaymentProof | null> {
  const q = query(
    collection(db, 'groups', groupId, 'proofs'),
    where('userId', '==', userId),
    where('round', '==', roundNumber)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() } as PaymentProof;
}
