/**
 * Example circles shown on the home screen when someone hasn't joined any yet.
 *
 * These are illustrations, not data: nothing here is written to or read from
 * Firestore, and every card is labelled as an example. They disappear as soon
 * as the person has a circle of their own. Wedding funds appear more than once
 * because that is the most common reason people start a circle.
 */
export type SampleCircle = {
  id: string;
  title: string;
  titleEn: string;
  category: string;
  status: string;
  contributionAmount: number;
  /** Shown in the English UI, so no won amounts appear there. */
  contributionAmountEn: number;
  totalMembers: number;
  cycle: string;
  orderLocked: boolean;
  emoji: string;
  color: string;
  /** Which round the example circle is on. */
  round: number;
};

export const SAMPLE_CIRCLES: SampleCircle[] = [
  { id: 'sample-wedding-1', title: '결혼 자금 모임', titleEn: 'Wedding fund circle', category: 'friends', status: 'active', contributionAmount: 500000, contributionAmountEn: 400, totalMembers: 8, cycle: 'monthly', orderLocked: true, emoji: 'ring', color: 'pink', round: 3 },
  { id: 'sample-wedding-2', title: '예식장 잔금 모임', titleEn: 'Venue balance circle', category: 'friends', status: 'active', contributionAmount: 300000, contributionAmountEn: 250, totalMembers: 6, cycle: 'monthly', orderLocked: true, emoji: 'ring', color: 'violet', round: 5 },
  { id: 'sample-wedding-3', title: '신혼집 보증금 모임', titleEn: 'First home deposit circle', category: 'family', status: 'active', contributionAmount: 1000000, contributionAmountEn: 800, totalMembers: 10, cycle: 'monthly', orderLocked: true, emoji: 'home', color: 'teal', round: 2 },
  { id: 'sample-car', title: '차 사기 모임', titleEn: 'New car circle', category: 'friends', status: 'active', contributionAmount: 400000, contributionAmountEn: 300, totalMembers: 7, cycle: 'monthly', orderLocked: true, emoji: 'car', color: 'blue', round: 4 },
  { id: 'sample-bali', title: '발리 여행 모임', titleEn: 'Bali trip circle', category: 'friends', status: 'active', contributionAmount: 200000, contributionAmountEn: 150, totalMembers: 6, cycle: 'monthly', orderLocked: true, emoji: 'beach', color: 'green', round: 1 },
  { id: 'sample-golf', title: '골프 여행 모임', titleEn: 'Golf trip circle', category: 'work', status: 'active', contributionAmount: 350000, contributionAmountEn: 280, totalMembers: 5, cycle: 'monthly', orderLocked: true, emoji: 'golf', color: 'amber', round: 2 },
  { id: 'sample-shop', title: '상가 사기 모임', titleEn: 'Storefront circle', category: 'work', status: 'active', contributionAmount: 2000000, contributionAmountEn: 1500, totalMembers: 12, cycle: 'monthly', orderLocked: true, emoji: 'shop', color: 'orange', round: 7 },
  { id: 'sample-sangjo', title: '상조 모임', titleEn: 'Mutual support circle', category: 'family', status: 'active', contributionAmount: 100000, contributionAmountEn: 80, totalMembers: 9, cycle: 'monthly', orderLocked: true, emoji: 'heart', color: 'slate', round: 6 },
];

/**
 * Example rows for the calendar and the notification feed, shown only while
 * those screens have nothing real in them. Same rule as the circles above:
 * clearly labelled as examples, never written anywhere, gone the moment the
 * person has data of their own.
 */
export type SampleRow = {
  id: string;
  title: string;
  titleEn: string;
  sub: string;
  subEn: string;
  meta: string;
  metaEn: string;
  tone: 'payment' | 'receive' | 'vote';
};

export const SAMPLE_EVENTS: SampleRow[] = [
  { id: 'ev-1', title: '납입일', titleEn: 'Payment due', sub: '결혼 자금 모임', subEn: 'Wedding fund circle', meta: '12월 20일', metaEn: 'Dec 20', tone: 'payment' },
  { id: 'ev-2', title: '내 차례 (수령)', titleEn: 'Your turn to receive', sub: '발리 여행 모임', subEn: 'Bali trip circle', meta: '12월 25일', metaEn: 'Dec 25', tone: 'receive' },
  { id: 'ev-3', title: '납입일', titleEn: 'Payment due', sub: '차 사기 모임', subEn: 'New car circle', meta: '1월 5일', metaEn: 'Jan 5', tone: 'payment' },
  { id: 'ev-4', title: '납입일', titleEn: 'Payment due', sub: '상조 모임', subEn: 'Mutual support circle', meta: '1월 10일', metaEn: 'Jan 10', tone: 'payment' },
];

export const SAMPLE_NOTIFICATIONS: SampleRow[] = [
  { id: 'nt-1', title: '납입 승인됨', titleEn: 'Payment approved', sub: '결혼 자금 모임 · 3회차', subEn: 'Wedding fund circle · round 3', meta: '2시간 전', metaEn: '2h ago', tone: 'receive' },
  { id: 'nt-2', title: '납입일이 3일 남았어요', titleEn: 'Payment due in 3 days', sub: '차 사기 모임', subEn: 'New car circle', meta: '어제', metaEn: 'Yesterday', tone: 'payment' },
  { id: 'nt-3', title: '이번 회차 수령자예요', titleEn: "You're this round's recipient", sub: '발리 여행 모임', subEn: 'Bali trip circle', meta: '3일 전', metaEn: '3d ago', tone: 'receive' },
];

/** Names drawn on the example rotation ring. */
export const SAMPLE_MEMBER_NAMES = {
  ko: ['지민', '수아', '현우', '다은', '준서', '서윤', '태호', '민재', '하늘', '유진', '도윤', '채원'],
  en: ['Mina', 'Soo', 'Hugo', 'Dana', 'Jun', 'Yuna', 'Theo', 'Max', 'Sky', 'Eugene', 'Doyun', 'Chae'],
};
