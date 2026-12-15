import { Platform } from 'react-native';

// RevenueCat API 키. 대시보드(app.revenuecat.com)에서 프로젝트 만들고
// iOS/Android 앱 연결하면 발급됨. 아직 세팅 전이라 비어있으면 결제 기능은
// 조용히 비활성화되고(계모임 개수 제한 없음), 앱이 죽지 않는다.
const IOS_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY || '';
const ANDROID_KEY = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY || '';

export const PRO_ENTITLEMENT_ID = 'pro';

let configured = false;
let Purchases: any = null;

function loadSdk(): any {
  if (Purchases) return Purchases;
  try {
    Purchases = require('react-native-purchases').default;
  } catch {
    Purchases = null;
  }
  return Purchases;
}

export function isIapAvailable(): boolean {
  const key = Platform.select({ ios: IOS_KEY, android: ANDROID_KEY, default: '' }) as string;
  return !!key && !!loadSdk();
}

/**
 * 앱 시작/로그인 시 한 번 호출. userId가 있으면 RevenueCat에 같은 유저로
 * 묶어서(여러 기기·재설치해도 구매 유지) 연결한다. 키가 없으면 아무것도 안 함.
 */
export async function configureIap(userId?: string | null): Promise<void> {
  const sdk = loadSdk();
  const key = Platform.select({ ios: IOS_KEY, android: ANDROID_KEY, default: '' }) as string;
  if (!sdk || !key) return;
  try {
    if (!configured) {
      sdk.configure({ apiKey: key, appUserID: userId || undefined });
      configured = true;
    } else if (userId) {
      await sdk.logIn(userId);
    }
  } catch (e) {
    console.warn('[iap] configure failed', e);
  }
}

export async function logOutIap(): Promise<void> {
  const sdk = loadSdk();
  if (!sdk || !configured) return;
  try {
    await sdk.logOut();
  } catch (e) {
    console.warn('[iap] logOut failed', e);
  }
}

export type IapOffering = {
  identifier: string;
  packages: { identifier: string; product: { priceString: string; title: string }; raw: any }[];
};

export async function getCurrentOffering(): Promise<IapOffering | null> {
  const sdk = loadSdk();
  if (!sdk || !isIapAvailable()) return null;
  try {
    const offerings = await sdk.getOfferings();
    const current = offerings.current;
    if (!current) return null;
    return {
      identifier: current.identifier,
      packages: current.availablePackages.map((p: any) => ({
        identifier: p.identifier,
        product: { priceString: p.product.priceString, title: p.product.title },
        raw: p,
      })),
    };
  } catch (e) {
    console.warn('[iap] getOfferings failed', e);
    return null;
  }
}

export async function purchasePackage(pkg: { raw: any }): Promise<boolean> {
  const sdk = loadSdk();
  if (!sdk) return false;
  try {
    const { customerInfo } = await sdk.purchasePackage(pkg.raw);
    return !!customerInfo.entitlements.active[PRO_ENTITLEMENT_ID];
  } catch (e: any) {
    if (e?.userCancelled) return false;
    console.warn('[iap] purchase failed', e);
    throw e;
  }
}

export async function restorePurchases(): Promise<boolean> {
  const sdk = loadSdk();
  if (!sdk) return false;
  try {
    const customerInfo = await sdk.restorePurchases();
    return !!customerInfo.entitlements.active[PRO_ENTITLEMENT_ID];
  } catch (e) {
    console.warn('[iap] restore failed', e);
    return false;
  }
}

export async function getIsPro(): Promise<boolean> {
  const sdk = loadSdk();
  if (!sdk || !isIapAvailable()) return false;
  try {
    const customerInfo = await sdk.getCustomerInfo();
    return !!customerInfo.entitlements.active[PRO_ENTITLEMENT_ID];
  } catch (e) {
    console.warn('[iap] getCustomerInfo failed', e);
    return false;
  }
}

export function addCustomerInfoListener(cb: (isPro: boolean) => void): () => void {
  const sdk = loadSdk();
  if (!sdk || !isIapAvailable()) return () => {};
  const listener = (customerInfo: any) => {
    cb(!!customerInfo?.entitlements?.active?.[PRO_ENTITLEMENT_ID]);
  };
  sdk.addCustomerInfoUpdateListener(listener);
  return () => {
    try {
      sdk.removeCustomerInfoUpdateListener(listener);
    } catch {}
  };
}
