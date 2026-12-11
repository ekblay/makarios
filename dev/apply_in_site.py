"""Runs inside the bench container. Started by apply_setup.py with a template name and encoded answers."""

import base64
import json
import sys

import frappe

# The answer the customer picked, and the ERPNext payment option it turns on.
PAYMENTS = {
    "Mobile money": ("Mobile Money", "Phone"),
    "Cash": ("Cash", "Cash"),
    "Bank transfer": ("Wire Transfer", "Bank"),
    "Card": ("Credit Card", "Bank"),
}
# ERPNext switches these on by default and the questionnaire does not offer them.
NOT_OFFERED = ("Cheque", "Bank Draft")
DEPOSITS = {"30%": 30, "50%": 50, "Full payment": 100}
# Not something the questionnaire asks yet.
BALANCE_DUE_DAYS = 30


def account(company: str, abbr: str, name: str, parent: str, account_type: str) -> str:
    existing = frappe.db.exists("Account", {"account_name": name, "company": company})
    return existing or frappe.get_doc({
        "doctype": "Account", "account_name": name, "company": company,
        "parent_account": f"{parent} - {abbr}", "account_type": account_type,
    }).insert().name


def packages(rows: list) -> None:
    for row in rows:
        name, price = row["name"], row["price"]
        if not frappe.db.exists("Item", name):
            frappe.get_doc({"doctype": "Item", "item_code": name, "item_group": "Services", "stock_uom": "Nos", "is_stock_item": 0}).insert()
        existing = frappe.db.exists("Item Price", {"item_code": name, "price_list": "Standard Selling"})
        doc = frappe.get_doc("Item Price", existing) if existing else frappe.get_doc({"doctype": "Item Price", "item_code": name, "price_list": "Standard Selling"})
        doc.price_list_rate = price
        doc.save()
        print(f"  package: {name}, GHS {price}")


def enable_payment(answer: str, company: str, abbr: str) -> str:
    """Switches on the payment option for an answer, with an account for the money, and returns its name."""
    mode, kind = PAYMENTS[answer]
    # the restaurant system already has a "Card" option of its own
    if answer == "Card" and frappe.db.exists("Mode of Payment", "Card"):
        mode = "Card"
    exists = frappe.db.exists("Mode of Payment", mode)
    doc = frappe.get_doc("Mode of Payment", mode) if exists else frappe.get_doc({"doctype": "Mode of Payment", "mode_of_payment": mode, "type": kind})
    doc.enabled = 1
    if not any(row.company == company for row in doc.accounts):
        if answer == "Cash":
            money_goes_to = frappe.db.get_value("Company", company, "default_cash_account") or account(company, abbr, "Cash", "Cash In Hand", "Cash")
        else:
            money_goes_to = account(company, abbr, "Mobile Money" if answer == "Mobile money" else "Bank", "Bank Accounts", "Bank")
        doc.append("accounts", {"company": company, "default_account": money_goes_to})
    doc.save()
    print(f"  payment option on: {mode}")
    return mode


def payment_options(chosen: list, company: str, abbr: str) -> None:
    for mode in NOT_OFFERED + tuple(mode for answer, (mode, _) in PAYMENTS.items() if answer not in chosen):
        if frappe.db.exists("Mode of Payment", mode):
            frappe.db.set_value("Mode of Payment", mode, "enabled", 0)
    for answer in PAYMENTS:
        if answer in chosen:
            enable_payment(answer, company, abbr)


def deposit(answer: str, company: str) -> None:
    share = DEPOSITS.get(answer)
    if not share:
        frappe.db.set_value("Company", company, "payment_terms", None)
        print("  deposit: none")
        return
    title = "Full payment on booking" if share == 100 else f"{share}% deposit on booking"
    if not frappe.db.exists("Payment Terms Template", title):
        parts = [("Deposit to confirm the booking", share, 0)]
        if share < 100:
            parts.append(("Balance", 100 - share, BALANCE_DUE_DAYS))
        frappe.get_doc({
            "doctype": "Payment Terms Template", "template_name": title,
            "terms": [{"description": d, "invoice_portion": p, "due_date_based_on": "Day(s) after invoice date", "credit_days": days} for d, p, days in parts],
        }).insert()
    frappe.db.set_value("Company", company, "payment_terms", title)
    print(f"  payment terms: {title}")


def menu(rows: list, business: str, branch: str, profile) -> None:
    """Gives the branch a menu holding only this business's dishes. The sample menu is left in place."""
    if not rows:
        return
    name = f"{business} menu"
    items = []
    for row in rows:
        if not frappe.db.exists("Item", row["name"]):
            frappe.get_doc({"doctype": "Item", "item_code": row["name"], "item_group": "Products", "stock_uom": "Nos", "is_stock_item": 0}).insert()
        items.append({"item": row["name"], "item_name": row["name"], "rate": row["price"]})
        print(f"  dish: {row['name']}, GHS {row['price']}")
    doc = frappe.get_doc("URY Menu", name) if frappe.db.exists("URY Menu", name) else frappe.get_doc({"doctype": "URY Menu", "__newname": name, "branch": branch})
    doc.enabled = 1
    doc.set("items", items)
    doc.insert() if doc.is_new() else doc.save()
    frappe.db.set_value("Branch", branch, "custom_active_menu", doc.name)
    profile.selling_price_list = frappe.db.get_value("URY Menu", doc.name, "price_list")


def tables(count: int, branch: str) -> None:
    """Leaves exactly `count` tables in use, adding more to the main room if needed. None are deleted."""
    names = frappe.get_all("URY Table", {"branch": branch, "is_take_away": 0}, pluck="name")
    names.sort(key=lambda n: int("".join(c for c in n if c.isdigit()) or 0))
    for position, name in enumerate(names):
        frappe.db.set_value("URY Table", name, "disabled", int(position >= count))
    room = frappe.db.get_value("URY Table", names[0], "restaurant_room") if names else frappe.db.get_value("URY Room", {"branch": branch})
    for number in range(len(names) + 1, count + 1):
        frappe.get_doc({"doctype": "URY Table", "table_name": f"T{number}", "branch": branch, "restaurant_room": room, "no_of_seats": 4}).insert()
    print(f"  tables in use: {count}")


def photography(answers: dict, business: str, company: str, abbr: str) -> set:
    packages(answers.get("packages") or [])
    payment_options(answers.get("payments") or [], company, abbr)
    deposit(answers.get("deposit"), company)
    return {"packages", "payments", "deposit"}


def restaurant(answers: dict, business: str, company: str, abbr: str) -> set:
    profile = frappe.get_doc("POS Profile", frappe.get_all("POS Profile", {"company": company}, pluck="name")[0])
    menu(answers.get("menu") or [], business, profile.branch, profile)
    if answers.get("tables") not in (None, ""):
        tables(answers["tables"], profile.branch)
    # the order screen offers only what is listed on its profile; the first one is preselected
    modes = [enable_payment(answer, company, abbr) for answer in PAYMENTS if answer in (answers.get("payments") or [])]
    modes.sort(key=lambda mode: mode != "Cash")
    if modes:
        profile.set("payments", [{"mode_of_payment": mode, "default": int(i == 0)} for i, mode in enumerate(modes)])
    profile.save()
    return {"menu", "tables", "payments"}


# the template a customer chose, the test site for it and what applies the answers
TEMPLATES = {"Photography": ("photo.localhost", photography), "Restaurant": ("restaurant.localhost", restaurant)}


def main(template: str, answers: dict, business: str) -> None:
    site, apply = TEMPLATES[template]
    frappe.init(site)
    frappe.connect()
    frappe.set_user("Administrator")
    try:
        company = frappe.db.get_single_value("Global Defaults", "default_company")
        abbr = frappe.db.get_value("Company", company, "abbr")
        print(f"Applying to {site} ({company})")
        used = apply(answers, business, company, abbr)
        # all or nothing, so a failure never leaves a half-set-up business
        frappe.db.commit()
        frappe.clear_cache()
    finally:
        frappe.destroy()
    print("  not applied yet:", ", ".join(sorted(set(answers) - used)) or "none")


sent = json.loads(base64.b64decode(sys.argv[2]))
main(sys.argv[1], sent["answers"], sent["business"])
