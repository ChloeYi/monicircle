import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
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

type SubscriptionContextValue = {
  isPro: boolean;
  loading: boolean;
  iapAvailable: boolean;
  offering: IapOffering | null;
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
  const lastUserId = useRef<string | null>(null);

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
        isPro,
        loading,
        iapAvailable: isIapAvailable(),
        offering,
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
