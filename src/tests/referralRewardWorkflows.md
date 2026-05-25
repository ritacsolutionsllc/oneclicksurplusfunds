# Referral and reward workflow checks

These are the core workflow checks covered by the implementation:

1. Referral attribution
- Visit `/?ref=VALIDCODE` or `/upgrade?ref=VALIDCODE`.
- The referral code is stored locally, validated, and claimed after authentication.
- Self-referrals and duplicate attribution are rejected server-side.

2. Support notification
- `claimReferral` creates a Referral, ManualFulfillmentQueue item, updates code use count, and sends support@oneclicksurplusfunds.com one notification per claimed referral.

3. Admin approval
- Admin approving a referral grants the referred member manual Pro access, creates one ReferralReward, and grants the referrer one free Pro month.
- Repeated approval does not create a second ReferralReward because the function checks for an existing referral reward.

4. Suggestion reward
- Users submit suggestions through the dashboard.
- Admin marking a suggestion implemented creates one SuggestionReward and grants one manual Pro month.
- Repeated implementation does not duplicate rewards.

5. Stripe sync
- Checkout metadata includes app/user/plan/referral data.
- Eligible referral checkout receives a 50% repeating discount for 3 months.
- Webhook events are logged in BillingEvent and update internal Subscription/User state.