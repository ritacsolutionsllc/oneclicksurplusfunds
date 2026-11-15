import { assertEquals } from "jsr:@std/assert@1";
import { state, reset, post } from "./mocks.ts";

const handler = (await import("../../base44/functions/stripeWebhook/entry.ts")).default;
Deno.env.set("STRIPE_WEBHOOK_SECRET", "whsec_test_dummy");
Deno.env.set("STRIPE_SECRET_KEY", "sk_test_dummy");
Deno.env.set("BASE44_APP_ID", "app_surplus");

const ev = (id: string, type: string, object: Record<string, unknown>) => ({ id, type, data: { object } });
const send = (e: unknown) => handler(post(e, { "stripe-signature": "valid" }));

Deno.test("billing email alone does not assign or reassign a subscription", async () => {
  reset({
    User: [
      { id: "u1", email: "buyer@example.com", plan: "pro_monthly", stripe_subscription_status: "active", stripe_subscription_id: "sub_1", stripe_customer_id: "cus_1" },
      { id: "u2", email: "other@example.com", plan: "free", stripe_subscription_status: "active" },
    ],
    Subscription: [{ id: "s1", user_email: "buyer@example.com", stripe_subscription_id: "sub_1", stripe_customer_id: "cus_1" }],
  }, { customers: { cus_1: { id: "cus_1", email: "other@example.com" } } });
  const r = await send(ev("evt_own", "customer.subscription.updated", {
    id: "sub_1", customer: "cus_1", status: "active", metadata: { plan: "pro_monthly" },
    items: { data: [{ price: { id: "p" } }] },
  }));
  assertEquals(r.status, 200);
  assertEquals(state.db.User.find((u: { id: string }) => u.id === "u1").plan, "pro_monthly");
  assertEquals(state.db.User.find((u: { id: string }) => u.id === "u2").plan, "free");
  assertEquals(state.db.Subscription[0].user_email, "buyer@example.com");
  assertEquals(state.calls.includes("stripe.customers.retrieve"), false);
});

Deno.test("email-only customer match is audited and does not grant a plan", async () => {
  reset({
    User: [{ id: "u1", email: "buyer@example.com", plan: "free" }],
  }, { customers: { cus_1: { id: "cus_1", email: "buyer@example.com" } } });
  await send(ev("evt_email", "customer.subscription.updated", {
    id: "sub_new", customer: "cus_1", status: "active", metadata: {},
  }));
  assertEquals(state.db.User[0].plan, "free");
  assertEquals(state.db.AuditLog[0].action, "billing_subscription_unlinked");
});

Deno.test("refund revokes only the stored lifetime entitlement", async () => {
  reset({
    User: [{ id: "u1", email: "buyer@example.com", plan: "lifetime_agency", stripe_subscription_id: "lifetime_cs_agency", stripe_subscription_status: "lifetime", stripe_customer_id: "cus_1" }],
  }, {
    sessions: [{ id: "cs_pro", payment_intent: "pi_pro", metadata: { user_email: "buyer@example.com", plan: "lifetime_pro", base44_app_id: "app_surplus" } }],
  });
  await send(ev("evt_ref", "charge.refunded", {
    id: "ch_pro", customer: "cus_1", payment_intent: "pi_pro", refunded: true,
    billing_details: { email: "other@example.com" },
  }));
  assertEquals(state.db.User[0].plan, "lifetime_agency");
  assertEquals(state.db.User[0].stripe_subscription_id, "lifetime_cs_agency");
  assertEquals(state.db.AuditLog[0].action, "billing_refunded_stale");
});

Deno.test("cancellation revokes only when the subscription id is the stored entitlement", async () => {
  reset({
    User: [{ id: "u1", email: "buyer@example.com", plan: "pro_annual", stripe_subscription_id: "sub_live", stripe_subscription_status: "active", stripe_customer_id: "cus_1" }],
  }, { customers: { cus_1: { id: "cus_1", email: "buyer@example.com" } } });
  await send(ev("evt_old", "customer.subscription.updated", {
    id: "sub_old", customer: "cus_1", status: "canceled", metadata: { user_email: "buyer@example.com", plan: "pro_monthly" },
  }));
  assertEquals(state.db.User[0].plan, "pro_annual");
  assertEquals(state.db.AuditLog[0].action, "billing_subscription_stale");

  reset({
    User: [{ id: "u1", email: "buyer@example.com", plan: "pro_monthly", stripe_subscription_id: "sub_live", stripe_subscription_status: "active" }],
  });
  await send(ev("evt_match", "customer.subscription.deleted", {
    id: "sub_live", customer: "cus_1", status: "canceled", metadata: { user_email: "buyer@example.com", plan: "pro_monthly" },
  }));
  assertEquals(state.db.User[0].plan, "free");
  assertEquals(state.db.User[0].stripe_subscription_status, "deleted");
});

Deno.test("a hold observed on the write re-read is not replaced with paid access", async () => {
  reset({
    User: [{ id: "u1", email: "buyer@example.com", plan: "pro_monthly", stripe_subscription_id: "sub_1", stripe_subscription_status: "active", stripe_customer_id: "cus_1" }],
    Subscription: [{ id: "s1", user_email: "buyer@example.com", stripe_subscription_id: "sub_1", stripe_customer_id: "cus_1" }],
  });
  state.onUserRead = () => { state.db.User[0].stripe_subscription_status = "refunded"; };
  await send(ev("evt_race", "customer.subscription.updated", {
    id: "sub_1", customer: "cus_1", status: "active", metadata: { user_email: "buyer@example.com", plan: "pro_monthly" },
  }));
  assertEquals(state.db.User[0].plan, "pro_monthly");
  assertEquals(state.db.User[0].stripe_subscription_status, "refunded");
  assertEquals(state.db.AuditLog.some((row: { action: string }) => row.action === "billing_grant_blocked"), true);
});

Deno.test("mixed-case stored email is still revoked by subscription id", async () => {
  reset({
    User: [{ id: "u1", email: "Buyer@Example.com", plan: "pro_monthly", stripe_subscription_id: "sub_1", stripe_subscription_status: "active", stripe_customer_id: "cus_1" }],
  }, {
    sessions: [{ id: "cs_1", payment_intent: "pi_1", subscription: "sub_1", metadata: { user_email: "buyer@example.com", plan: "pro_monthly", base44_app_id: "app_surplus" } }],
  });
  await send(ev("evt_case", "charge.dispute.created", { id: "dp_1", charge: { id: "ch_1", customer: "cus_1", payment_intent: "pi_1", billing_details: { email: "other@example.com" } } }));
  assertEquals(state.db.User[0].plan, "free");
  assertEquals(state.db.User[0].stripe_subscription_status, "disputed");
});
