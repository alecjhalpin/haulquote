import {
  ErrorCode, deepLinkToSubscriptions, fetchProducts, finishTransaction, getActiveSubscriptions, initConnection,
  isEligibleForIntroOfferIOS, purchaseErrorListener, purchaseUpdatedListener, requestPurchase, restorePurchases,
  type ProductSubscription,
} from 'expo-iap';
import { MONTHLY, PLAN_IDS, YEARLY, type BuyResult, type Plan, type Store } from './plans';

let connecting: Promise<unknown> | null = null;
function connect() {
  connecting ??= initConnection().catch((e) => {
    connecting = null;
    throw e;
  });
  return connecting;
}

const hasPro = async () => {
  const subs = await getActiveSubscriptions(PLAN_IDS);
  return subs.some((s) => s.isActive && PLAN_IDS.includes(s.productId));
};

const UNIT_DAYS: Record<string, number> = { day: 1, week: 7, month: 30, year: 365 };

async function toPlan(p: ProductSubscription): Promise<Plan> {
  let trialDays = 0;
  if (p.platform === 'ios' && p.introductoryPricePaymentModeIOS === 'free-trial') {
    const eligible = p.subscriptionGroupIdIOS
      ? await isEligibleForIntroOfferIOS(p.subscriptionGroupIdIOS).catch(() => false)
      : false;
    if (eligible) {
      const unit = UNIT_DAYS[p.introductoryPriceSubscriptionPeriodIOS ?? ''] ?? 0;
      trialDays = unit * Math.max(1, Number(p.introductoryPriceNumberOfPeriodsIOS ?? 1) || 1);
    }
  }
  return {
    id: p.id,
    price: p.displayPrice,
    amount: p.price ?? null,
    currency: p.currency,
    period: p.id === YEARLY ? 'year' : 'month',
    trialDays,
  };
}

export const store: Store = {
  start: (onChange) => {
    const sub = purchaseUpdatedListener(async (purchase) => {
      if (purchase.purchaseState !== 'purchased') return;
      await finishTransaction({ purchase, isConsumable: false }).catch(() => undefined);
      const pro = await hasPro().catch(() => null);
      if (pro !== null) onChange(pro);
    });
    connect().catch(() => undefined);
    return () => sub.remove();
  },
  check: async () => {
    try {
      await connect();
      return await hasPro();
    } catch {
      return null;
    }
  },
  plans: async () => {
    await connect();
    const found = (await fetchProducts({ skus: PLAN_IDS, type: 'subs' })) as ProductSubscription[] | null;
    const plans = await Promise.all((found ?? []).map(toPlan));
    return plans.sort((a) => (a.id === MONTHLY ? 1 : -1));
  },
  buy: async (id) => {
    await connect();
    return new Promise<BuyResult>((resolve, reject) => {
      const done = (fn: () => void) => {
        ok.remove();
        bad.remove();
        fn();
      };
      const ok = purchaseUpdatedListener((p) => {
        if (p.productId !== id) return;
        done(() => resolve(p.purchaseState === 'purchased' ? 'purchased' : 'pending'));
      });
      const bad = purchaseErrorListener((e) => {
        if (e.code === ErrorCode.UserCancelled) done(() => resolve('cancelled'));
        else if (e.code === ErrorCode.DeferredPayment || e.code === ErrorCode.Pending) done(() => resolve('pending'));
        else done(() => reject(new Error(e.message)));
      });
      // The outcome arrives through the listeners; this only reports a failure to open the sheet.
      requestPurchase({ request: { apple: { sku: id }, google: { skus: [id] } }, type: 'subs' }).catch((e: unknown) =>
        done(() => reject(e instanceof Error ? e : new Error('The App Store did not respond.'))),
      );
    });
  },
  restore: async () => {
    await connect();
    await restorePurchases();
    return hasPro();
  },
  manage: () => deepLinkToSubscriptions({}),
};
