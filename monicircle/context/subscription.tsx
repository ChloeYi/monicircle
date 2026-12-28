import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  configureIap,
  logOutIap,
  getIsPro,
  addCustomerInfoListener,
  getCurrentOffering,
  purchasePackage as iapPurchasePackage,
  restorePurchases as iapRestorePurchases,
  isIapAvailable,
  type IapOffering,
} from '@/lib/iap';
import { useAuth } from './auth';

// 로그인 여부와 상관없이, 앱을 처음 실행한 시점으로부터 5일간은 전체
// 기능을 전부 열어준다(결제 요구 없음). 5일이 지나면 평소대로 실제
// 구독 여부(isPro)에 따라 결제 화면으로 안내한다. 기기별 로컬 저장소
// 기준이라 재설치하면 다시 5일이 시작된다.
const TRIAL_DAYS = 5;
const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;
const TRIAL_FIRST_LAUNCH_KEY = 'trial_first_launch_at';

type SubscriptionContextValue = {
  isPro: boolean;
  loading: boolean;
  iapAvailable: boolean;
  offering: IapOffering | null;
  isTrialActive: boolean;
  /** 실제 구독(체험 기간 제외). 결제 화면을 띄울지 정할 때 쓴다. */
  isSubscribed: boolean;
  refreshOffering: () => Promise<void>;
  purchase: (pkg: IapOffering['packages'][number]) => Promise<boolean>;
  restore: () => Promise<boolean>;
};

const SubscriptionContext = createContext<SubscriptionContextValue | undefined>(undefined);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { state } = useAuth();
  const [isPro, setIsPro] = useState(false);
  const [loading, setLoading] = useState(true);
  const [offering, setOffering] = useState<IapOffering | null>(null);
  const [isTrialActive, setIsTrialActive] = useState(false);
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(TRIAL_FIRST_LAUNCH_KEY);
        let firstLaunch = stored ? parseInt(stored, 10) : NaN;
        if (!stored || Number.isNaN(firstLaunch)) {
          firstLaunch = Date.now();
          await AsyncStorage.setItem(TRIAL_FIRST_LAUNCH_KEY, String(firstLaunch));
        }
        setIsTrialActive(Date.now() - firstLaunch < TRIAL_MS);
      } catch {
        // 저장소를 못 읽으면 체험 기간 혜택 없이 평소대로 동작한다.
        setIsTrialActive(false);
      }
    })();
  }, []);

  useEffect(() => {
    const uid = state.status === 'authenticated' ? state.user.uid : null;
    // 로그인한(비-게스트) 실 사용자일 때만 RevenueCat에 같은 유저로 묶는다.
    // 게스트는 애초에 구매 화면에 도달하지 않도록 막혀있다(가입 유도).
    if (uid && uid !== lastUserId.current) {
      lastUserId.current = uid;
      configureIap(uid).then(refresh);
    } else if (!uid && lastUserId.current) {
      lastUserId.current = null;
      logOutIap();
      setIsPro(false);
      setLoading(false);
    } else if (!uid) {
      setLoading(false);
    }
  }, [state.status, state.status === 'authenticated' ? state.user.uid : null]);

  useEffect(() => {
    const unsub = addCustomerInfoListener((pro) => setIsPro(pro));
    return unsub;
  }, []);

  async function refresh() {
    setLoading(true);
    try {
      const pro = await getIsPro();
      setIsPro(pro);
    } finally {
      setLoading(false);
    }
  }

  async function refreshOffering() {
    const o = await getCurrentOffering();
    setOffering(o);
  }

  async function purchase(pkg: IapOffering['packages'][number]) {
    const ok = await iapPurchasePackage(pkg);
    if (ok) setIsPro(true);
    return ok;
  }

  async function restore() {
    const ok = await iapRestorePurchases();
    setIsPro(ok);
    return ok;
  }

  return (
    <SubscriptionContext.Provider
      value={{
        // 체험 기간(첫 실행 후 5일) 중에는 로그인 여부/실제 구독 여부와
        // 상관없이 Pro 기능을 전부 열어준다. 체험 기간이 끝나면 실제
        // isPro 값대로 결제 화면이 뜬다.
        isPro: isPro || isTrialActive,
        loading,
        iapAvailable: isIapAvailable(),
        offering,
        isTrialActive,
        isSubscribed: isPro,
        refreshOffering,
        purchase,
        restore,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error('useSubscription must be used within SubscriptionProvider');
  return ctx;
}
