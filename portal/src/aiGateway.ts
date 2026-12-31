import express from "express";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * The AI gateway customer sites use for the website builder.
 *
 * Frappe Builder can be pointed at a gateway through `ai_keys` in the site config. Each site gets its own
 * key here; the one real provider key never leaves the portal. A request is refused when the site's balance
 * is empty, and the cost of each answer is taken off the balance afterwards. Routes follow the contract
 * Builder expects: an OpenAI-style API under /openai/v1 and the balance at /v1/key/balance.
 *
 * Credits: 1 credit is worth AI_CREDITS_PER_USD per dollar of provider cost (default 100, so 1 credit = 1 US cent).
 * What a credit is sold for is a pricing decision made elsewhere.
 */
export type AiAccount = { keyHash: string; credits: number; spent: number; period?: string; used?: number };
/** Credits a plan gives for a period (a month, or the trial). Unused ones do not carry over; bought ones do. */
export type Allowance = { period: string; credits: number };

const allowanceLeft = (org: any, a: Allowance) => Math.max(0, a.credits - (org.ai?.period === a.period ? org.ai?.used ?? 0 : 0));
/** What a business can spend now: what is left of its allowance, plus bought credits. */
export const availableCredits = (org: any, a: Allowance) => allowanceLeft(org, a) + (org.ai?.credits ?? 0);

/** Takes a cost from the allowance first, since that lapses, and the rest from bought credits. */
function spend(org: any, a: Allowance, cost: number) {
  const fromAllowance = Math.min(cost, allowanceLeft(org, a));
  org.ai.used = (org.ai.period === a.period ? org.ai.used ?? 0 : 0) + fromAllowance;
  org.ai.period = a.period;
  org.ai.credits = Math.max(0, org.ai.credits - (cost - fromAllowance));
  org.ai.spent += cost;
}
export type Store = { read: () => any; write: (s: any) => void };

const upstreamUrl = () => (process.env.AI_UPSTREAM_URL || "https://api.anthropic.com/v1").replace(/\/$/, "");
const upstreamKey = () => process.env.AI_UPSTREAM_KEY || "";
export const gatewayEnabled = () => upstreamKey().length > 0;
const creditsPerUsd = () => Number(process.env.AI_CREDITS_PER_USD || 100);
export const allowedModels = () => (process.env.AI_MODELS || "claude-sonnet-5-5").split(",").map(m => m.trim()).filter(Boolean);

/** US dollars per million tokens, as "model:in:out,model:in:out". Set the real figures before launch. */
function prices(model: string): { input: number; output: number } {
  const table = (process.env.AI_PRICES || "").split(",").map(x => x.split(":"));
  const row = table.find(r => r[0] === model);
  // an unlisted model is charged generously rather than for free
  return row ? { input: Number(row[1]), output: Number(row[2]) } : { input: 5, output: 25 };
}

/** The credits one answer costs, rounded up so a request is never free. */
export function costInCredits(model: string, promptTokens: number, completionTokens: number): number {
  const p = prices(model);
  const usd = (promptTokens * p.input + completionTokens * p.output) / 1_000_000;
  return Math.max(1, Math.ceil(usd * creditsPerUsd()));
}

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
export const newKey = () => `mkai_${randomBytes(24).toString("base64url")}`;

function accountFor(s: any, bearer: string): { orgId: string; account: AiAccount } | null {
  if (!bearer) return null;
  const given = Buffer.from(hashKey(bearer));
  for (const [orgId, org] of Object.entries<any>(s.orgs)) {
    const stored = org.ai?.keyHash;
    if (stored && stored.length === given.length && timingSafeEqual(Buffer.from(stored), given)) return { orgId, account: org.ai };
  }
  return null;
}
const bearerOf = (req: any) => String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
const refuse = (res: any, status: number, message: string) => res.status(status).json({ error: { message, type: "gateway_error" } });

/** Issues a fresh key for a business, keeping only its hash. Returns the key once. */
export function issueKey(s: any, orgId: string): string {
  const org = s.orgs[orgId], key = newKey();
  org.ai = { ...org.ai, credits: org.ai?.credits ?? 0, spent: org.ai?.spent ?? 0, keyHash: hashKey(key) };
  return key;
}

/** Adds credits to a business's balance. A negative amount takes them away. */
export function grantCredits(s: any, orgId: string, credits: number) {
  const org = s.orgs[orgId];
  org.ai = { keyHash: "", spent: 0, ...org.ai, credits: Math.max(0, (org.ai?.credits ?? 0) + credits) };
}

/** Builds the router. It brings its own JSON parser because prompts carry pictures, far past the portal's 50 KB default. */
export function aiGateway(store: Store, allowance: (org: any) => Allowance) {
  const router = express.Router();
  const json = express.json({ limit: "25mb" });

  router.get("/v1/key/balance", (req, res) => {
    const s = store.read(), found = accountFor(s, bearerOf(req));
    if (!found) return refuse(res, 401, "Unknown key");
    const org = s.orgs[found.orgId];
    res.json({ balance: availableCredits(org, allowance(org)), spent: found.account.spent });
  });

  router.get("/openai/v1/models", (req, res) => {
    if (!accountFor(store.read(), bearerOf(req))) return refuse(res, 401, "Unknown key");
    res.json({ object: "list", data: allowedModels().map(id => ({ id, object: "model", owned_by: "makarios" })) });
  });

  router.post("/openai/v1/chat/completions", json, async (req, res) => {
    const state = store.read(), found = accountFor(state, bearerOf(req));
    if (!found) return refuse(res, 401, "Unknown key");
    if (!gatewayEnabled()) return refuse(res, 503, "The website builder is not switched on yet");
    const body = req.body || {}, model = String(body.model || "").replace(/^[\w-]+\//, "");
    if (!allowedModels().includes(model)) return refuse(res, 400, `The model ${model || "(none)"} is not available`);
    const before = state.orgs[found.orgId];
    if (!(availableCredits(before, allowance(before)) > 0)) return refuse(res, 402, "You are out of credit. Buy more to keep designing.");
    const stream = body.stream === true;
    const forwarded = { ...body, model, ...(stream ? { stream_options: { include_usage: true } } : {}) };
    let usage: any;
    try {
      const upstream = await fetch(`${upstreamUrl()}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${upstreamKey()}`, "x-api-key": upstreamKey(), "anthropic-version": "2023-06-01" },
        body: JSON.stringify(forwarded),
        signal: AbortSignal.timeout(300000),
      });
      res.status(upstream.status);
      res.setHeader("content-type", upstream.headers.get("content-type") || "application/json");
      if (!stream || !upstream.body) {
        const text = await upstream.text();
        try { usage = JSON.parse(text).usage; } catch { /* an error body has no usage */ }
        res.send(text);
      } else {
        const decoder = new TextDecoder();
        let tail = "";
        for await (const chunk of upstream.body as any) {
          res.write(chunk);
          tail = (tail + decoder.decode(chunk, { stream: true })).slice(-4000);
          const match = [...tail.matchAll(/"usage"\s*:\s*(\{[^{}]*\})/g)].pop();
          if (match) { try { usage = JSON.parse(match[1]); } catch { /* partial, wait for more */ } }
        }
        res.end();
      }
    } catch (e: any) {
      console.error("AI gateway upstream failed", e.message);
      if (!res.headersSent) return refuse(res, 502, "The AI service could not be reached. Please try again.");
      return res.end();
    }
    // A request that got no usage figure is still charged the minimum, so a failure mode cannot be free
    const cost = costInCredits(model, usage?.prompt_tokens || 0, usage?.completion_tokens || 0);
    const s = store.read(), org = s.orgs[found.orgId];
    if (org?.ai) {
      spend(org, allowance(org), cost);
      store.write(s);
    }
  });
  return router;
}
