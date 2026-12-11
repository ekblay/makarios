"""Paystack payment links for a hotel's deposits and bills, on the hotel's own Paystack account.

Kamra decides what a link is for and posts the money. This only speaks Paystack: one call out to start a
payment, one webhook in (makarios_core.paystack.webhook). Paystack signs a webhook with the account's
secret key, so there is no separate webhook secret to keep.
"""

import hashlib
import hmac
import json

import frappe
from frappe.utils import get_url

GATEWAY = "Paystack"
API = "https://api.paystack.co/transaction/initialize"
SIGNUP_URL = "https://dashboard.paystack.com/#/signup"


def _pesewas(amount: float) -> int:
    return int(round(float(amount) * 100))


def initialize_body(*, amount: float, currency: str, reference: str, customer: dict, notes: dict, description: str) -> dict:
    """What Paystack is asked for. It needs an email, so a guest with none gets a placeholder that never receives mail."""
    return {
        "amount": _pesewas(amount),
        "currency": currency,
        "email": customer.get("email") or f"guest-{reference}@guest.invalid",
        # one Paystack reference can be paid once, and a folio can be re-linked
        "reference": reference,
        "metadata": {**notes, "custom_fields": [{"display_name": "For", "variable_name": "for", "value": description[:100]}]},
    }


def create_link(settings, *, amount: float, currency: str, reference: str, description: str, customer: dict, notes: dict) -> tuple[str, str]:
    """Returns (link id, payment page url). The link id is the Paystack reference."""
    import requests

    secret = settings.get_password("key_secret", raise_exception=False)
    if not secret:
        frappe.throw("The Paystack secret key is required for live payment links.")
    ref = f"{reference}-{frappe.generate_hash(length=8)}"
    resp = requests.post(
        API,
        json=initialize_body(amount=amount, currency=currency, reference=ref, customer=customer, notes=notes, description=description),
        headers={"Authorization": f"Bearer {secret}"},
        timeout=20,
    )
    try:
        data = resp.json()
    except ValueError:
        data = {}
    if resp.status_code >= 400 or not data.get("status"):
        frappe.throw(f"Paystack refused the payment link: {data.get('message') or resp.status_code}")
    return data["data"]["reference"], data["data"]["authorization_url"]


def test_link(link_id: str) -> str:
    return f"https://checkout.paystack.com/test/{link_id}"


def info() -> dict:
    return {
        "gateway": GATEWAY,
        "webhook_url": get_url("/api/method/makarios_core.paystack.webhook"),
        "signup_url": SIGNUP_URL,
        "needs_webhook": True,
    }


def _paid(payload: bytes) -> dict | None:
    try:
        event = json.loads(payload or b"{}")
    except ValueError:
        return None
    if event.get("event") != "charge.success":
        return None
    return event.get("data") or None


def webhook_folio(payload: bytes) -> str | None:
    return ((_paid(payload) or {}).get("metadata") or {}).get("folio")


def signature(secret: str, payload: bytes) -> str:
    return hmac.new(secret.encode(), payload or b"", hashlib.sha512).hexdigest()


def verify_webhook(settings, payload: bytes, headers: dict) -> dict | None:
    """Always verified, test mode too. With no secret key there is nothing to check against, so the call is refused."""
    secret = settings.get_password("key_secret", raise_exception=False)
    given = headers.get("x-paystack-signature") or ""
    if not secret or not hmac.compare_digest(given, signature(secret, payload)):
        frappe.throw("Invalid webhook signature", frappe.PermissionError)
    data = _paid(payload) or {}
    return {"link_id": data.get("reference") or "", "amount": float(data.get("amount") or 0) / 100}


@frappe.whitelist(allow_guest=True, methods=["POST"])
def webhook():
    """Paystack calls this on charge.success. Point the Paystack webhook at /api/method/makarios_core.paystack.webhook"""
    from kamra.payments import _webhook

    return _webhook(GATEWAY)
