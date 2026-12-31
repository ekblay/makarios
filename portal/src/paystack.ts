import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paystack billing for the portal's own subscriptions (not for customer sites).
 * The secret key decides test or live: a key starting sk_test_ is test mode.
 */
const baseUrl = () => process.env.PAYSTACK_API_URL || "https://api.paystack.co";
export const paystackKey = () => process.env.PAYSTACK_SECRET_KEY || "";
export const paystackEnabled = () => paystackKey().length > 0;
export const paystackMode = () => (paystackKey().startsWith("sk_live_") ? "live" : "test");

/** Paystack takes amounts in the smallest unit: pesewas for GHS. */
export const toPesewas = (ghs: number) => Math.round(ghs * 100);

/** The cedis a business pays each month: plan price plus every monthly add-on it has chosen. */
export function monthlyTotal(org: any, addOnCatalogue: any[]): number {
  const extras = addOnCatalogue
    .filter((a: any) => a.billing === "month" && !a.includedIn?.includes(org.school.planId))
    .reduce((sum: number, a: any) => sum + a.price * (org.addOns?.[a.id] || 0), 0);
  return Number(org.school.monthlyPrice) + extras;
}

/** True when `signature` is the HMAC-SHA512 of the raw body under the secret key, as Paystack sends it. */
export function validSignature(rawBody: Buffer | undefined, signature: unknown, key = paystackKey()): boolean {
  if (!rawBody || !key || typeof signature !== "string") return false;
  const expected = createHmac("sha512", key).update(rawBody).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Calls Paystack and returns its `data`. Throws an Error with Paystack's own message when it refuses. */
export async function paystack(method: "GET" | "POST", path: string, body?: unknown): Promise<any> {
  const response = await fetch(baseUrl() + path, {
    method,
    headers: { authorization: `Bearer ${paystackKey()}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const json: any = await response.json().catch(() => ({}));
  if (!response.ok || json.status === false) throw new Error(json.message || `Paystack answered ${response.status}`);
  return json.data;
}

/** Returns the code of the monthly Paystack plan for this amount, creating it the first time the amount is used. */
export async function ensurePlan(known: Record<string, string>, amountGhs: number): Promise<string> {
  const key = String(toPesewas(amountGhs));
  if (known[key]) return known[key];
  const plan = await paystack("POST", "/plan", {
    name: `Makarios GHS ${amountGhs} a month`,
    amount: toPesewas(amountGhs),
    interval: "monthly",
    currency: "GHS",
  });
  known[key] = plan.plan_code;
  return plan.plan_code;
}
