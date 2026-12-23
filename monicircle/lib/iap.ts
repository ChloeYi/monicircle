import { Platform } from 'react-native';

// react-native-iap(Nitro, v17)로 App Store(StoreKit) / Google Play에 직접 연결.
// 중간 서버(RevenueCat 등) 없이, 기기에서 영수증/구매 상태를 직접 조회한다.
export const PRO_ENTITLEMENT_ID = 'pro';

export const PRODUCT_IDS = {
  yearly: 'com.monicircle.app.pro.yearly',
  lifetime: 'com.monicircle.app.pro.lifetime',
} as const;

let sdk: any = null;
let connected = false;
let cachedIsPro: boolean | null = null;
let proListeners: Array<(isPro: boolean) => void> = [];
let purchaseSub: { remove(): void } | null = null;
let errorSub: { remove(): void } | null = null;

function loadSdk(): any {
  // There is no StoreKit / Play Billing in a browser, and the web build of the
  // module still resolves -- its calls then throw and surface as a red error
  // box over the login screen. Purchases are native-only, so don't load it.
  if (Platform.OS === 'web') return null;
  if (sdk) return sdk;
  try {
    sdk = require('react-native-iap');
  } catch {
    sdk = null;
  }
  return sdk;
}

export function isIapAvailable(): boolean {
  // 네이티브 모듈(Nitro)이 빌드에 포함돼 있어야 true. Expo Go/웹에서는 항상 false.
  return !!loadSdk();
}

/**
 * 앱 시작/로그인 시 한 번 호출. StoreKit/Play Billing 커넥션을 연다.
 */
export async function configureIap(_userId?: string | null): Promise<void> {
  const s = loadSdk();
  if (!s || connected) return;
  try {
    const ok = await s.initConnection();
    if (!ok) return;
    connected = true;
    purchaseSub = s.purchaseUpdatedListener(async (purchase: any) => {
      try {
        await s.finishTransaction({ purchase, isConsumable: false });
        await refreshProStatus();
      } catch (e) {
        console.warn('[iap] finishTransaction failed', e);
      }
    });
    errorSub = s.purchaseErrorListener((e: any) => {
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
  const s = loadSdk();
  if (!s || !isIapAvailable()) return null;
  try {
    const [subs, nonConsumables] = await Promise.all([
      s.fetchProducts({ skus: [PRODUCT_IDS.yearly], type: 'subs' }),
      s.fetchProducts({ skus: [PRODUCT_IDS.lifetime], type: 'in-app' }),
    ]);
    const all = [...(subs || []), ...(nonConsumables || [])];
    const packages = all.map((p: any) => ({
      identifier: p.id,
      product: { priceString: p.displayPrice || '', title: p.title || p.id },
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
  const s = loadSdk();
  if (!s) return false;
  const productId = pkg.raw?.id;
  const isYearly = productId === PRODUCT_IDS.yearly;
  try {
    await s.requestPurchase({
      request: {
        apple: { sku: productId },
        google: { skus: [productId] },
      },
      type: isYearly ? 'subs' : 'in-app',
    });
    // 실제 pro 반영은 purchaseUpdatedListener -> refreshProStatus 에서 처리됨.
    await new Promise((r) => setTimeout(r, 800));
    return await refreshProStatus();
  } catch (e: any) {
    if (e?.code === 'E_USER_CANCELLED' || e?.code === 'user-cancelled') return false;
    console.warn('[iap] purchase failed', e);
    throw e;
  }
}

export async function restorePurchases(): Promise<boolean> {
  const s = loadSdk();
  if (!s) return false;
  try {
    await s.restorePurchases();
  } catch (e) {
    console.warn('[iap] restorePurchases failed', e);
  }
  return refreshProStatus();
}

async function refreshProStatus(): Promise<boolean> {
  const s = loadSdk();
  if (!s || !isIapAvailable()) return false;
  try {
    const purchases = await s.getAvailablePurchases();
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
