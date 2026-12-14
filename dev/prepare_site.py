"""Runs inside the bench container: gives a new site its company and the basics its template needs.

Started by create_site.py. Safe to run again.
"""

import base64
import json
import os
import secrets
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
        # nobody is told this one: the owner chooses their own through the invite link
        "full_name": owner, "email": email, "password": secrets.token_urlsafe(24),
    })
    if not frappe.db.exists("Company", business):
        raise RuntimeError(f"Company setup did not finish: {result}")
    return abbr


def owner_login(site: str, email: str) -> None:
    """Makes sure the owner can sign in, and prints a link to choose a password if they never have."""
    user = frappe.get_doc("User", email)
    if not user.enabled:
        user.enabled = 1
        user.save()
    if not user.last_login:
        # a password from an earlier run of this script stops working once the invite is issued
        from frappe.utils.password import update_password

        update_password(email, secrets.token_urlsafe(24))
        # on a laptop the site address Frappe knows has no port, but the containers publish 8000
        link = user._reset_password(send_email=False)
        if not os.environ.get("MAKARIOS_SITE_BASE"):
            link = link.replace(f"http://{site}/", f"http://{site}:8000/")
        print(f"Invite: {link}")


def creative_services(business: str, abbr: str, email: str) -> None:
    # the CRM keeps its own currency and does not take it from the company
    frappe.db.set_single_value("FCRM Settings", "currency", "GHS")


STATUSES = ["Enquiry", "Proposed", "Confirmed", "Completed", "Cancelled"]


def engagements(business: str, abbr: str, email: str) -> None:
    """Creates the Engagement record, the diary: what someone is booked for, where, when and for how much.

    Used for speakers, and for musicians and freelancers, whose gigs and projects have the same shape."""
    frappe.db.set_single_value("FCRM Settings", "currency", "GHS")
    if not frappe.db.exists("DocType", "Engagement"):
        def field(name, kind, label, **more):
            return {"fieldname": name, "fieldtype": kind, "label": label, **more}

        frappe.get_doc({
            "doctype": "DocType", "name": "Engagement", "module": "Selling", "custom": 1,
            "autoname": "format:ENG-{#####}", "title_field": "event_name", "sort_field": "starts_on", "sort_order": "ASC",
            "track_changes": 1, "allow_import": 1, "show_title_field_in_link": 1,
            "fields": [
                field("event_name", "Data", "Event", reqd=1, in_list_view=1),
                field("status", "Select", "Status", options="\n".join(STATUSES), default="Enquiry", in_list_view=1, in_standard_filter=1),
                field("engagement_type", "Select", "Type", in_standard_filter=1),
                field("starts_on", "Datetime", "Starts", reqd=1, in_list_view=1),
                field("ends_on", "Datetime", "Ends"),
                field("details", "Section Break", "Where and for whom"),
                field("host", "Data", "Host"),
                field("host_phone", "Data", "Host phone", options="Phone"),
                field("venue", "Data", "Venue"),
                field("city", "Data", "City"),
                field("lead", "Link", "Enquiry", options="CRM Lead"),
                field("money", "Section Break", "Fee"),
                field("fee", "Currency", "Fee", in_list_view=1),
                field("deposit", "Currency", "Deposit"),
                field("deposit_paid", "Check", "Deposit received"),
                field("logistics", "Section Break", "Travel and stay"),
                field("travel", "Small Text", "Travel"),
                field("accommodation", "Small Text", "Accommodation"),
                field("notes", "Text Editor", "Notes"),
            ],
            "permissions": [
                {"role": role, "read": 1, "write": 1, "create": 1, "delete": int(role != "Sales User"), "report": 1, "export": 1, "email": 1, "print": 1, "share": 1}
                for role in ("System Manager", "Sales Manager", "Sales User")
            ],
        }).insert()
    if not frappe.db.exists("Calendar View", "Engagement"):
        frappe.get_doc({"doctype": "Calendar View", "reference_doctype": "Engagement", "subject_field": "event_name",
                        "start_date_field": "starts_on", "end_date_field": "ends_on"}).insert(set_name="Engagement")
    if not frappe.db.exists("Kanban Board", "Engagements"):
        frappe.get_doc({"doctype": "Kanban Board", "kanban_board_name": "Engagements", "reference_doctype": "Engagement",
                        "field_name": "status", "columns": [{"column_name": s, "status": "Active"} for s in STATUSES]}).insert()

    if not frappe.db.exists("Workspace", "Itinerary"):
        links = [("Calendar", "/desk/engagement/view/calendar/Engagement"), ("Pipeline", "/desk/engagement/view/kanban/Engagements"),
                 ("All engagements", "/desk/engagement/view/report"), ("Enquiries", "/crm")]
        frappe.get_doc({
            "doctype": "Workspace", "name": "Itinerary", "label": "Itinerary", "title": "Itinerary", "module": "Selling", "public": 1,
            "content": json.dumps([{"id": f"s{i}", "type": "shortcut", "data": {"shortcut_name": label, "col": 3}} for i, (label, _) in enumerate(links)]),
            "shortcuts": [{"label": label, "type": "URL", "url": url} for label, url in links],
        }).insert()


def hotels_and_stays(business: str, abbr: str, email: str) -> None:
    """Kamra keeps its own rooms and bookings, so the site only needs its company and apps for now."""


def food_and_drink(business: str, abbr: str, email: str) -> None:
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
        setup = {"Creative services": creative_services, "Food and drink": food_and_drink, "Hotels and stays": hotels_and_stays, "Personal brand": engagements, "Musicians and freelancers": engagements}[sent["template"]]
        setup(sent["business"], abbr, sent["email"])
        owner_login(site, sent["email"])
        frappe.db.commit()
        print(f"  company: {sent['business']} ({abbr})")
    finally:
        frappe.destroy()


main(sys.argv[1], json.loads(base64.b64decode(sys.argv[2])))
