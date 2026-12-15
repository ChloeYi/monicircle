import { Platform } from 'react-native';

// react-native-iap으로 App Store(StoreKit) / Google Play에 직접 연결.
// 중간 서버(RevenueCat 등) 없이, 기기에서 영수증/구매 상태를 직접 조회한다.
export const PRO_ENTITLEMENT_ID = 'pro';

export const PRODUCT_IDS = {
  yearly: 'com.monicircle.app.pro.yearly',
  lifetime: 'com.monicircle.app.pro.lifetime',
} as const;

const SUBSCRIPTION_SKUS = [PRODUCT_IDS.yearly];
const NON_CONSUMABLE_SKUS = [PRODUCT_IDS.lifetime];

let RNIap: any = null;
let connected = false;
let cachedIsPro: boolean | null = null;
let proListeners: Array<(isPro: boolean) => void> = [];

function loadSdk(): any {
  if (RNIap) return RNIap;
  try {
    RNIap = require('react-native-iap');
  } catch {
    RNIap = null;
  }
  return RNIap;
}

export function isIapAvailable(): boolean {
  // 네이티브 모듈이 빌드에 포함돼 있어야 true. Expo Go/웹에서는 항상 false.
  return !!loadSdk();
}

/**
 * 앱 시작/로그인 시 한 번 호출. StoreKit/Play Billing 커넥션을 연다.
 */
export async function configureIap(_userId?: string | null): Promise<void> {
  const sdk = loadSdk();
  if (!sdk || connected) return;
  try {
    await sdk.initConnection();
    connected = true;
    // 구매/업데이트 리스너 — 구매 성공 시 영수증 종료(finishTransaction) 처리
    sdk.purchaseUpdatedListener(async (purchase: any) => {
      try {
        const isConsumable = false; // 둘 다 소모성 아님(구독/평생구매)
        await sdk.finishTransaction({ purchase, isConsumable });
        await refreshProStatus();
      } catch (e) {
        console.warn('[iap] finishTransaction failed', e);
      }
    });
    sdk.purchaseErrorListener((e: any) => {
      console.warn('[iap] purchase error', e);
    });
    await refreshProStatus();
  } catch (e) {
    console.warn('[iap] initConnection failed', e);
  }
}

export async function logOutIap(): Promise<void> {
  cachedIsPro = null;
  emitPro(false);
}

export type IapOffering = {
  identifier: string;
  packages: { identifier: string; product: { priceString: string; title: string }; raw: any }[];
};

export async function getCurrentOffering(): Promise<IapOffering | null> {
  const sdk = loadSdk();
  if (!sdk || !isIapAvailable()) return null;
  try {
    const subs = await sdk.getSubscriptions({ skus: SUBSCRIPTION_SKUS });
    const nonConsumables = await sdk.getProducts({ skus: NON_CONSUMABLE_SKUS });
    const packages = [...subs, ...nonConsumables].map((p: any) => ({
      identifier: p.productId,
      product: {
        priceString: p.localizedPrice || p.price || '',
        title: p.title || p.productId,
      },
      raw: p,
    }));
    if (packages.length === 0) return null;
    return { identifier: 'default', packages };
  } catch (e) {
    console.warn('[iap] getOfferings failed', e);
    return null;
  }
}

export async function purchasePackage(pkg: { raw: any }): Promise<boolean> {
  const sdk = loadSdk();
  if (!sdk) return false;
  const productId = pkg.raw?.productId;
  try {
    if (productId === PRODUCT_IDS.yearly) {
      await sdk.requestSubscription({ sku: productId });
    } else {
      await sdk.requestPurchase({ sku: productId });
    }
    // 실제 pro 반영은 purchaseUpdatedListener -> refreshProStatus 에서 처리됨.
    // 짧게 기다렸다가 현재 상태 반환.
    await new Promise((r) => setTimeout(r, 800));
    return await refreshProStatus();
  } catch (e: any) {
    if (e?.code === 'E_USER_CANCELLED') return false;
    console.warn('[iap] purchase failed', e);
    throw e;
  }
}

export async function restorePurchases(): Promise<boolean> {
  return refreshProStatus();
}

async function refreshProStatus(): Promise<boolean> {
  const sdk = loadSdk();
  if (!sdk || !isIapAvailable()) return false;
  try {
    const purchases = await sdk.getAvailablePurchases();
    const owned = (purchases || []).some(
      (p: any) => p.productId === PRODUCT_IDS.yearly || p.productId === PRODUCT_IDS.lifetime
    );
    cachedIsPro = owned;
    emitPro(owned);
    return owned;
  } catch (e) {
    console.warn('[iap] getAvailablePurchases failed', e);
    return cachedIsPro ?? false;
  }
}

export async function getIsPro(): Promise<boolean> {
  if (cachedIsPro !== null) return cachedIsPro;
  return refreshProStatus();
}

export function addCustomerInfoListener(cb: (isPro: boolean) => void): () => void {
  proListeners.push(cb);
  return () => {
    proListeners = proListeners.filter((l) => l !== cb);
  };
}

function emitPro(isPro: boolean) {
  proListeners.forEach((l) => l(isPro));
}
