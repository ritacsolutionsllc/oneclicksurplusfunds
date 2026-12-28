import { useState } from 'react';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { trackEvent, EVENTS } from '@/lib/analytics';
import { PLAN_PRICING } from '@/lib/plan';

function storedReferralCode() {
  try {
    return localStorage.getItem('oneclick_referral_code');
  } catch {
    return null;
  }
}

function goToRegister() {
  const returnTo = window.location.pathname + window.location.search;
  window.location.href = `/register?returnTo=${encodeURIComponent(returnTo)}`;
}

/**
 * Starts a Stripe subscription checkout. Subscriptions are tied to an account, so signed-out
 * visitors create one first and come back to the page they were on.
 */
export function usePlanCheckout({ source, user }) {
  const [loadingKey, setLoadingKey] = useState(null);

  const startCheckout = async (planKey) => {
    if (!PLAN_PRICING[planKey]) return;
    trackEvent(EVENTS.PRIMARY_CTA_CLICK, { cta: 'choose_plan', plan: planKey, location: source });
    // null means signed out; undefined means the account is still loading, and the server checks anyway.
    if (user === null) {
      goToRegister();
      return;
    }

    // Checkout must run as a top-level page. Inside the builder preview (iframe) the tab is opened
    // synchronously in the click handler so popup blockers keep the user activation.
    const isFramed = window.self !== window.top;
    const tab = isFramed ? window.open('', '_blank') : null;
    if (isFramed && !tab) {
      toast.error('Allow popups to continue to checkout.');
      return;
    }
    if (tab) tab.opener = null;

    setLoadingKey(planKey);
    trackEvent(EVENTS.CHECKOUT_STARTED, { plan: planKey, source });
    try {
      // Amounts come from the server-side catalog; the webhook grants the plan (metadata.plan).
      const res = await base44.functions.invoke('createCheckoutSession', {
        plan: planKey,
        referral_code: storedReferralCode(),
      });
      const url = res?.data?.url;
      if (!url) throw new Error('No checkout URL returned');
      if (tab) tab.location.replace(url);
      else window.location.href = url;
    } catch (err) {
      tab?.close();
      const status = err?.response?.status;
      if (status === 401) {
        base44.auth.redirectToLogin(window.location.href);
        return;
      }
      trackEvent(EVENTS.CHECKOUT_FAILED, { plan: planKey, source, code: String(status || 'error') });
      toast.error('Could not start checkout. Please try again.');
    } finally {
      setLoadingKey(null);
    }
  };

  return { startCheckout, loadingKey };
}
