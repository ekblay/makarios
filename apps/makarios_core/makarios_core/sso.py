"""Signs a business owner into their site with a pass from the Makarios portal."""

import time

import frappe

from makarios_core.passes import LONGEST_LIFE, read_pass


@frappe.whitelist(allow_guest=True, methods=["GET"])
def login(token: str = ""):
    """Takes a pass once and starts the owner's session. Never signs anyone in as Administrator."""
    data = read_pass(token, frappe.conf.get("makarios_sso_secret"), frappe.local.site, time.time())
    user = data and data["email"]
    usable = user and user.lower() not in ("administrator", "guest") and frappe.db.get_value("User", user, "enabled")
    # set only if absent, so of two requests carrying one pass only the first gets in
    if not (usable and frappe.cache.set(frappe.cache.make_key(f"makarios_pass:{data['nonce']}"), 1, nx=True, ex=LONGEST_LIFE)):
        frappe.respond_as_web_page(
            "Sign-in link expired",
            "Go back to your Makarios portal and choose Open workspace again.",
            http_status_code=403,
            indicator_color="red",
        )
        return
    frappe.local.login_manager.login_as(user)
    frappe.local.response["type"] = "redirect"
    frappe.local.response["location"] = "/app"


@frappe.whitelist(allow_guest=True, methods=["GET"])
def portal() -> str:
    """Where this site's login page sends someone who wants to sign in with Makarios."""
    url = frappe.conf.get("makarios_portal_url")
    return f"{url}/open-site" if url and frappe.conf.get("makarios_sso_secret") else ""
