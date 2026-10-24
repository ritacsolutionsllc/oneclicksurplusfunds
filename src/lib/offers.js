// Single source of truth for time-boxed offers, so marketing banners and checkout
// can never disagree (the lifetime banner kept running after checkout had closed it).
export const LIFETIME_OFFER_ENDS_AT = new Date('2026-07-05T07:00:00Z');

export function isLifetimeOfferActive(now = Date.now()) {
  return now < LIFETIME_OFFER_ENDS_AT.getTime();
}
