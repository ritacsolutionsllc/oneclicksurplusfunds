import { assert, assertEquals } from "jsr:@std/assert@1";
import { state, reset, post, served } from "./mocks.ts";
import { evaluateFeeCap as serverRules } from "../../base44/shared/feeCapRules.ts";
import { evaluateFeeCap as uiRules } from "../../src/lib/feeCapRules.js";
import { normalizeEnformionResults } from "../../base44/shared/enformion.ts";
import { cleanSignToken } from "../../base44/shared/signToken.ts";
import { esc } from "../../base44/shared/html.ts";
import { seatLimit, isProPlan, isPaidPlan } from "../../base44/shared/plans.ts";

Deno.env.set("STRIPE_SECRET_KEY", "******");
Deno.env.set("BASE44_APP_ID", "app_surplus");
const load = async (name: string) => {
  const mod = await import(`../../base44/functions/${name}/entry.ts`);
  return mod.default || served.handler;
};
const checkout = await load("createCheckoutSession");
const submitSignature = await load("submitSignature");
const getForSigning = await load("getAgreementForSigning");
const adminRewards = await load("adminRewards");
const setUserPlan = await load("setUserPlan");

const APP = { "X-Base44-App-Url": "https://oneclicksurplusfunds.com" };
const BUYER = { id: "u1", email: "buyer@example.com" };
const buy = (plan: string) => checkout(post({ plan }, APP));

Deno.test("an existing subscriber is sent to the billing portal, not a second checkout", async () => {
  for (const status of ["active", "trialing", "past_due"]) {
    reset({}, { strictSubscriptions: true, subscriptions: { sub_1: { id: "sub_1", status, customer: "cus_1" } } });
    state.user = { ...BUYER, stripe_subscription_id: "sub_1" };
    const res = await buy("agency_monthly");
    assertEquals(res.status, 200);
    assertEquals((await res.json()).url, "https://portal.example");
    assertEquals(state.lastPortalCreate, { customer: "cus_1", return_url: "https://oneclicksurplusfunds.com/billing" });
    assertEquals(state.calls.includes("stripe.checkout.sessions.create"), false);
  }
});

Deno.test("a subscription known only from the Subscription row also blocks a second checkout", async () => {
  reset({ Subscription: [{ id: "s1", user_email: BUYER.email, stripe_subscription_id: "sub_2" }] },
    { strictSubscriptions: true, subscriptions: { sub_2: { id: "sub_2", status: "active", customer: "cus_2" } } });
  state.user = BUYER;
  assertEquals((await (await buy("pro_monthly")).json()).existing_subscription, true);
});

Deno.test("a returning customer can buy again but does not get a second free trial", async () => {
  reset({ Subscription: [{ id: "s1", user_email: BUYER.email, stripe_subscription_id: "sub_old" }] },
    { strictSubscriptions: true, subscriptions: { sub_old: { id: "sub_old", status: "canceled", customer: "cus_1" } } });
  state.user = { ...BUYER, stripe_subscription_id: "sub_gone" };
  assertEquals((await buy("pro_monthly")).status, 200);
  assertEquals("trial_period_days" in state.lastCheckoutCreate.params.subscription_data, false);
});

Deno.test("a first-time customer keeps the free trial", async () => {
  reset({}, { strictSubscriptions: true });
  state.user = BUYER;
  assertEquals((await buy("pro_monthly")).status, 200);
  assert(state.lastCheckoutCreate.params.subscription_data.trial_period_days > 0);
});

Deno.test("a Stripe outage stops checkout instead of risking a double charge", async () => {
  reset({}, { outage: true });
  state.user = { ...BUYER, stripe_subscription_id: "sub_1" };
  assertEquals((await buy("pro_monthly")).status, 500);
  assertEquals(state.calls.includes("stripe.checkout.sessions.create"), false);
});

Deno.test("checkout rejects unknown, retired and signed-out requests", async () => {
  reset(); state.user = BUYER;
  for (const plan of ["lifetime_pro", "constructor", ""]) assertEquals((await buy(plan)).status, 400);
  state.user = null;
  assertEquals((await buy("pro_monthly")).status, 401);
});

const TOKEN = "a".repeat(32);
const PNG = "data:image/png;base64,AAAA";
Deno.test("signing endpoints reject a token that is a query operator", async () => {
  reset({ Agreement: [{ id: "a1", sign_token: TOKEN, status: "sent" }] });
  for (const token of [{ $ne: null }, { $regex: "." }, [TOKEN], null, "", "short", 5]) {
    assertEquals(cleanSignToken(token), null);
    assertEquals((await getForSigning(post({ token }))).status, 404);
    assertEquals((await submitSignature(post({ token, signer_name: "A B", signature_data_url: PNG }))).status, 404);
  }
  assertEquals(state.calls.includes("Agreement.filter"), false);
  assertEquals(cleanSignToken(TOKEN), TOKEN);
});

Deno.test("a valid sign link still loads and signs, and bad input is refused", async () => {
  const seed = { Agreement: [{ id: "a1", sign_token: TOKEN, status: "sent", type: "fee_agreement", fee_percent: 20, claim_id: "c1" }], Claim: [{ id: "c1", state: "OH", amount: 10000 }] };
  reset(seed);
  assertEquals((await getForSigning(post({ token: TOKEN }))).status, 200);
  for (const bad of [{ signer_name: "" }, { signer_name: { a: 1 } }, { signature_data_url: "https://evil.example/x.png" }, { signature_data_url: "data:text/html;base64,AAAA" }, { signer_email: "nope" }]) {
    assertEquals((await submitSignature(post({ token: TOKEN, signer_name: "A B", signature_data_url: PNG, ...bad }))).status, 400);
  }
  assertEquals((await submitSignature(post({ token: TOKEN, signer_name: "A B", signature_data_url: PNG }))).status, 200);
  assertEquals(state.db.Agreement[0].status, "signed");
});

Deno.test("fee caps see a flat fee that exceeds the cap, in the UI and on the server", () => {
  const base = { state: "FL", processType: "mortgage_foreclosure", agreementType: "assignment", surplusAmount: 10000 };
  for (const rules of [serverRules, uiRules] as any[]) {
    assertEquals(rules({ ...base, feePercent: 5, feeAmount: 3000 }).level, "block");
    assert(rules({ ...base, feePercent: 5, feeAmount: 400 }).level !== "block");
    assertEquals(rules({ ...base, feePercent: 20 }).level, "block");
  }
});

Deno.test("reward months never replace a paid Pro or Agency plan, and they stack", async () => {
  const run = async (user: any) => {
    reset({ SuggestionSubmission: [{ id: "g1", user_email: user.email }], User: [user] });
    state.user = { id: "adm", email: "admin@example.com", role: "admin" };
    const res = await adminRewards(post({ action: "implement_suggestion", suggestion_id: "g1" }));
    assertEquals(res.status, 200);
    return [(await res.json()).grants.submitter, state.db.User[0]];
  };
  const [paid, paidUser] = await run({ id: "u1", email: "a@example.com", plan: "agency_annual" });
  assertEquals([paid.outcome, paidUser.plan, paidUser.manual_pro_access_until], ["credit_due", "agency_annual", undefined]);
  const [free, freeUser] = await run({ id: "u1", email: "a@example.com", plan: "free" });
  assertEquals([free.outcome, freeUser.plan], ["granted", "pro_monthly"]);
  const later = new Date(Date.now() + 20 * 86400000).toISOString();
  const [stacked] = await run({ id: "u1", email: "a@example.com", plan: "pro_monthly", manual_pro_access_until: later });
  assert(Date.parse(stacked.until) > Date.parse(later) + 27 * 86400000);
});

Deno.test("an admin plan change is written to the audit log", async () => {
  reset({ User: [{ id: "u1", email: "a@example.com", plan: "free" }] });
  state.user = { id: "adm", email: "admin@example.com", role: "admin" };
  assertEquals((await setUserPlan(post({ user_id: "u1", plan: "pro_monthly" }))).status, 200);
  assertEquals(state.db.AuditLog[0].details, { previous_plan: "free", new_plan: "pro_monthly" });
});

Deno.test("provider answers: reverse lookups map, empty answers are not a match", () => {
  assertEquals(normalizeEnformionResults({}), []);
  assertEquals(normalizeEnformionResults({ requestId: "x", totalRequestExecutionTimeMs: 5 }), []);
  const [hit] = normalizeEnformionResults({ PhoneNumber: "555", Names: [{ FirstName: "A", LastName: "B" }], Addresses: [{ City: "X", State: "OH" }] });
  assertEquals([hit.name, hit.phones[0].value, hit.city], ["A B", "555", "X"]);
});

Deno.test("shared helpers", () => {
  assertEquals(esc(`<a href="x">'&`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
  assertEquals([seatLimit("agency_plus_annual"), seatLimit("agency_monthly"), seatLimit("pro_monthly"), seatLimit(null)], [15, 5, 0, 0]);
  assertEquals([isProPlan("starter_monthly"), isProPlan("lifetime_agency"), isPaidPlan("starter_annual"), isPaidPlan("free"), isPaidPlan(undefined)], [false, true, true, false, false]);
});
