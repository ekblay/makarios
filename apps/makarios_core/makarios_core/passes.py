"""The pass the Makarios portal signs so a site's owner can come in without a second password.

Plain Python with no Frappe in it, so it can be tested on its own. The portal makes the same pass in
portal/src/sso.ts: base64url(JSON {site, email, exp, nonce}) "." base64url(HMAC-SHA256 of the first part).
"""

import base64
import hashlib
import hmac
import json

LONGEST_LIFE = 120  # seconds a pass may still have to run; anything longer was not made by our portal


def _decode(part: str) -> bytes:
    return base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))


def read_pass(token: str, secret: str, site: str, now: float) -> dict | None:
    """The pass's contents if it was signed for this site and is still in date, else nothing."""
    if not (token and secret and site):
        return None
    try:
        body, signature = token.split(".")
        expected = hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest()
        if not hmac.compare_digest(expected, _decode(signature)):
            return None
        data = json.loads(_decode(body))
        left = float(data["exp"]) - now
        if data["site"] != site or not 0 < left <= LONGEST_LIFE or not data["email"] or not data["nonce"]:
            return None
    except (ValueError, KeyError, TypeError):
        return None
    return data
