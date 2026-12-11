"""Runs inside the bench container. Started by apply_setup.py with a site name and encoded answers."""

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


def payment_options(chosen: list, company: str, abbr: str) -> None:
    cash = lambda: frappe.db.get_value("Company", company, "default_cash_account") or account(company, abbr, "Cash", "Cash In Hand", "Cash")
    wallet = lambda: account(company, abbr, "Mobile Money", "Bank Accounts", "Bank")
    bank = lambda: account(company, abbr, "Bank", "Bank Accounts", "Bank")
    for mode in NOT_OFFERED:
        if frappe.db.exists("Mode of Payment", mode):
            frappe.db.set_value("Mode of Payment", mode, "enabled", 0)
    for answer, (mode, kind) in PAYMENTS.items():
        exists = frappe.db.exists("Mode of Payment", mode)
        if answer not in chosen:
            if exists:
                frappe.db.set_value("Mode of Payment", mode, "enabled", 0)
            continue
        doc = frappe.get_doc("Mode of Payment", mode) if exists else frappe.get_doc({"doctype": "Mode of Payment", "mode_of_payment": mode, "type": kind})
        doc.enabled = 1
        if not any(row.company == company for row in doc.accounts):
            money_goes_to = {"Mobile money": wallet, "Cash": cash}.get(answer, bank)()
            doc.append("accounts", {"company": company, "default_account": money_goes_to})
        doc.save()
        print(f"  payment option on: {mode}")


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


def main(site: str, answers: dict) -> None:
    frappe.init(site)
    frappe.connect()
    frappe.set_user("Administrator")
    try:
        company = frappe.db.get_single_value("Global Defaults", "default_company")
        abbr = frappe.db.get_value("Company", company, "abbr")
        print(f"Applying to {site} ({company})")
        packages(answers.get("packages") or [])
        payment_options(answers.get("payments") or [], company, abbr)
        deposit(answers.get("deposit"), company)
        # all or nothing, so a failure never leaves a half-set-up business
        frappe.db.commit()
    finally:
        frappe.destroy()
    unused = sorted(set(answers) - {"packages", "payments", "deposit"})
    print("  not applied yet:", ", ".join(unused) or "none")


main(sys.argv[1], json.loads(base64.b64decode(sys.argv[2])))
