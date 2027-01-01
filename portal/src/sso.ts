import { createHmac, randomBytes } from "node:crypto";

/** The key one business's site and the portal share. Derived, so nothing extra has to be stored. */
export const ssoSecret = (portalSecret: string, orgId: string) => createHmac("sha256", portalSecret).update(`sso:${orgId}`).digest("hex");

const encode = (raw: Buffer | string) => Buffer.from(raw).toString("base64url");

/** A one-minute, single-use pass into a site. The site reads it in makarios_core/passes.py. */
export function signPass(secret: string, site: string, email: string) {
  const body = encode(JSON.stringify({ site, email, exp: Math.floor(Date.now() / 1000) + 60, nonce: randomBytes(16).toString("hex") }));
  return `${body}.${encode(createHmac("sha256", secret).update(body).digest())}`;
}
