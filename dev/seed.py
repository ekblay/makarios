"""Sample data for trying the two test sites. Safe to run again.

docker compose -f dev/docker-compose.yml exec -T bench bash -lc \
  'cd /workspace/frappe-bench/sites && ../env/bin/python -' < dev/seed.py
"""

import frappe

# Not yet confirmed by an accountant. See docs/build-plan.md.
GHANA_TAXES = [("VAT", 15), ("NHIL", 2.5), ("GETFund", 2.5)]

PACKAGES = [("Portrait Session", 600), ("Event Coverage (half day)", 1800), ("Wedding Package", 6500)]

LEADS = [("Efua", "Mensah"), ("Kwame", "Owusu"), ("Abena", "Asante")]


def get_or_insert(doctype, filters, values):
    name = frappe.db.exists(doctype, filters)
    return name or frappe.get_doc({"doctype": doctype, **filters, **values}).insert().name


def taxes(company, abbr):
    parent = f"Duties and Taxes - {abbr}"
    rows = []
    for label, rate in GHANA_TAXES:
        account = get_or_insert(
            "Account",
            {"account_name": label, "company": company},
            {"parent_account": parent, "account_type": "Tax", "tax_rate": rate},
        )
        rows.append({"charge_type": "On Net Total", "account_head": account, "rate": rate, "description": label})
    get_or_insert(
        "Sales Taxes and Charges Template",
        {"title": "Ghana VAT (unconfirmed)", "company": company},
        {"taxes": rows},
    )


def photography():
    # The CRM keeps its own currency and does not take it from the company.
    frappe.db.set_single_value("FCRM Settings", "currency", "GHS")
    for name, price in PACKAGES:
        get_or_insert("Item", {"item_code": name}, {"item_group": "Services", "stock_uom": "Nos", "is_stock_item": 0})
        get_or_insert("Item Price", {"item_code": name, "price_list": "Standard Selling"}, {"price_list_rate": price})
    for first_name, last_name in LEADS:
        lead = frappe.get_doc("CRM Lead", get_or_insert("CRM Lead", {"first_name": first_name}, {}))
        lead.last_name = last_name
        lead.save()


def restaurant():
    """The order screen only admits users listed on the branch and the POS profile."""
    for doctype, name, table in [("Branch", "Kofi Kitchen", "user"), ("POS Profile", "Kofi Kitchen", "applicable_for_users")]:
        doc = frappe.get_doc(doctype, name)
        if not any(row.user == "Administrator" for row in doc.get(table)):
            doc.append(table, {"user": "Administrator"})
            doc.save()


for site, company, abbr in [("photo.localhost", "Ama Studio", "AS"), ("restaurant.localhost", "Kofi Kitchen", "KK")]:
    frappe.init(site)
    frappe.connect()
    frappe.set_user("Administrator")
    taxes(company, abbr)
    if site.startswith("photo"):
        photography()
    elif frappe.db.exists("Branch", "Kofi Kitchen"):
        restaurant()
    frappe.db.commit()
    print("seeded", site)
    frappe.destroy()
