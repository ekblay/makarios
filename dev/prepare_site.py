"""Runs inside the bench container: gives a new site its company and the basics its template needs.

Started by create_site.py. Safe to run again.
"""

import base64
import json
import sys

import frappe


def company(business: str, owner: str, email: str) -> str:
    """Runs first-time setup for a Ghanaian business and returns the company abbreviation."""
    existing = frappe.db.get_value("Company", business, "abbr")
    if existing:
        return existing
    from frappe.desk.page.setup_wizard.setup_wizard import setup_complete

    abbr = "".join(word[0] for word in business.split()).upper()[:5]
    year = frappe.utils.getdate().year
    result = setup_complete({
        "language": "English", "country": "Ghana", "timezone": "Africa/Accra", "currency": "GHS",
        "company_name": business, "company_abbr": abbr, "chart_of_accounts": "Standard",
        "fy_start_date": f"{year}-01-01", "fy_end_date": f"{year}-12-31", "setup_demo": 0,
        # a throwaway local test password, as in wizard.sh
        "full_name": owner, "email": email, "password": "Makarios-local-1",
    })
    if not frappe.db.exists("Company", business):
        raise RuntimeError(f"Company setup did not finish: {result}")
    return abbr


def photography(business: str, abbr: str, email: str) -> None:
    # the CRM keeps its own currency and does not take it from the company
    frappe.db.set_single_value("FCRM Settings", "currency", "GHS")


def restaurant(business: str, abbr: str, email: str) -> None:
    """Creates the branch, dining room, till and kitchen with the restaurant system's own setup."""
    if not frappe.db.exists("Customer", "Walk-in Customer"):
        frappe.get_doc({"doctype": "Customer", "customer_name": "Walk-in Customer"}).insert()
    if not frappe.db.exists("POS Profile", business):
        from ury.ury.api.minimal.business_setup import submit_configure_data

        outcome = submit_configure_data({
            "branch": {"branchName": business, "invoicePrefix": f"{abbr}-INV-"},
            "rooms": [{"name": "Main Dining"}],
            "paymentMethods": [{"name": "Cash"}],
        })
        if not frappe.db.exists("POS Profile", business):
            raise RuntimeError(f"The till was not created: {outcome}")
    # the order screen only admits users listed on the branch and the till
    for doctype, table in [("Branch", "user"), ("POS Profile", "applicable_for_users")]:
        doc = frappe.get_doc(doctype, business)
        listed = {row.user for row in doc.get(table)}
        for user in {"Administrator", email} - listed:
            doc.append(table, {"user": user})
        doc.save()


def main(site: str, sent: dict) -> None:
    frappe.init(site)
    frappe.connect()
    frappe.set_user("Administrator")
    try:
        abbr = company(sent["business"], sent["owner"], sent["email"])
        setup = {"Photography": photography, "Restaurant": restaurant}[sent["template"]]
        setup(sent["business"], abbr, sent["email"])
        frappe.db.commit()
        print(f"  company: {sent['business']} ({abbr})")
    finally:
        frappe.destroy()


main(sys.argv[1], json.loads(base64.b64decode(sys.argv[2])))
