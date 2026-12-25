"""Runs inside the bench container. Started by apply_setup.py with a template name, encoded answers and optionally a site."""

import re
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


def make_orderable(dishes: list, branch: str, warehouse: str) -> None:
    """The till greys out a dish with no production record, and the kitchen only receives its own item groups."""
    units = frappe.get_all("URY Production Unit", {"branch": branch}, ["name", "department"], order_by="name")
    if not units:
        raise RuntimeError(f"{branch} has no kitchen to send orders to.")
    kitchen = frappe.get_doc("URY Production Unit", units[0].name)
    if not frappe.db.exists("URY Production Item Groups", {"item_group": "Products", "parent": ["in", [u.name for u in units]]}):
        kitchen.append("item_groups", {"item_group": "Products"})
        kitchen.save()
    for dish in dishes:
        if not frappe.db.exists("URY Item Production Configuration", {"item": dish, "branch": branch}):
            frappe.get_doc({
                "doctype": "URY Item Production Configuration", "item": dish, "branch": branch,
                "department": units[0].department, "active": 1, "production_policy": "DIRECT_RETAIL",
                # sold without counting stock, which the questionnaire does not set up yet
                "direct_retail_warehouse": warehouse, "availability_mode": "Always Available", "controlled_by_sales_plan": 0,
            }).insert()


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
    make_orderable([row["name"] for row in rows], branch, profile.warehouse)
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
        frappe.get_doc({"doctype": "URY Table", "branch": branch, "restaurant_room": room, "no_of_seats": 4}).insert(set_name=f"T{number}")
    print(f"  tables in use: {count}")


def creative_services(answers: dict, business: str, company: str, abbr: str) -> set:
    packages(answers.get("packages") or [])
    payment_options(answers.get("payments") or [], company, abbr)
    deposit(answers.get("deposit"), company)
    return {"packages", "payments", "deposit"}


def food_and_drink(answers: dict, business: str, company: str, abbr: str) -> set:
    profile = frappe.get_doc("POS Profile", frappe.get_all("POS Profile", {"company": company}, pluck="name")[0])
    menu(answers.get("menu") or [], business, profile.branch, profile)
    if answers.get("tables") not in (None, ""):
        tables(answers["tables"], profile.branch)
    # the order screen offers only what is listed on its profile; the first one is preselected
    modes = [enable_payment(answer, company, abbr) for answer in PAYMENTS if answer in (answers.get("payments") or [])]
    modes.sort(key=lambda mode: mode != "Cash")
    if modes:
        profile.set("payments", [{"mode_of_payment": mode, "default": int(i == 0)} for i, mode in enumerate(modes)])
    # no receipt printer is set up, and by default the till takes no payment until a bill has printed
    profile.custom_enable_payment_without_printing = 1
    profile.save()
    return {"menu", "tables", "payments"}


# a conversation channel the questionnaire offers, and the lead source it is tagged with
SOURCES = {"WhatsApp": "WhatsApp", "Email": "Email", "Instagram": "Instagram", "Facebook Messenger": "Facebook Messenger", "Phone calls": "Phone call"}


def engagements(answers: dict, business: str, company: str, abbr: str) -> set:
    """Personal brand and musicians and freelancers ask the same things under different names."""
    packages(answers.get("fees") or answers.get("services") or [])
    payment_options(answers.get("payments") or [], company, abbr)
    deposit(answers.get("deposit"), company)
    for channel in answers.get("channels") or []:
        name = SOURCES[channel]
        if not frappe.db.exists("CRM Lead Source", name):
            frappe.get_doc({"doctype": "CRM Lead Source", "source_name": name}).insert()
        print(f"  conversations from: {name}")
    kinds = answers.get("booked") or answers.get("work") or []
    if kinds:
        doc = frappe.get_doc("DocType", "Engagement")
        next(f for f in doc.fields if f.fieldname == "engagement_type").options = "\n".join(["", *kinds])
        doc.save()
        print(f"  engagement types: {', '.join(kinds)}")
    return {"fees", "services", "payments", "deposit", "channels", "booked", "work"}


def code_for(name: str, taken: set) -> str:
    """A short room type code from its name, made unique."""
    base = "".join(w[0] for w in name.split()).upper() or "RM"
    code, n = base, 2
    while code in taken:
        code, n = f"{base}{n}", n + 1
    taken.add(code)
    return code


def hotels_and_stays(answers: dict, business: str, company: str, abbr: str) -> set:
    """Sets up the property in Kamra. The rooms are numbered from 101, split across the room types in order."""
    payment_options(answers.get("payments") or [], company, abbr)
    from kamra.api import setup_property

    types = [t for t in (answers.get("roomTypes") or []) if t.get("name")]
    if not types:
        types = [{"name": "Standard room", "price": 0}]
    total = max(int(answers.get("rooms") or len(types)), len(types))
    per, extra = divmod(total, len(types))
    codes, room_types, rooms, number = set(), [], [], 101
    for i, t in enumerate(types):
        code = code_for(t["name"], codes)
        room_types.append({"code": code, "name": t["name"], "base_price": t.get("price") or 0})
        count = per + (1 if i < extra else 0)
        rooms.append({"room_type_code": code, "numbers": [str(number + n) for n in range(count)]})
        number += count
    prop = {"property_name": business, "country": "Ghana"}
    if answers.get("kind") == "Short-term rental":
        prop["property_kind"] = "Short Term Rental"
    if frappe.db.exists("Property", business):
        frappe.db.set_value("Property", business, "country", "Ghana")
        # a site made before the Ghana pack kept the generic pack's 5%
        if frappe.db.get_value("Property", business, "gst_rate_low") == 5:
            frappe.db.set_value("Property", business, "gst_rate_low", 20)
        print(f"  property already set up: {business}")
    else:
        made = setup_property({"property": prop, "room_types": room_types, "rooms": rooms})
        print(f"  property: {made['property']}, {made['room_types']} room types, {made['rooms']} rooms")
    # Kamra seeds a large security deposit, so it is always set from the answer, never left at its default
    place = {"security_deposit_amount": answers.get("securityDeposit") or 0}
    if answers.get("city"):
        place["city"] = answers["city"]
    if answers.get("address"):
        # the booking page prints the city after the address, so a typed-in city would show twice
        city = re.escape(answers.get("city", "").strip())
        address = answers["address"].strip()
        place["address_line"] = (re.sub(rf"[\s,]+{city}[\s,.]*$", "", address, flags=re.I) if city else address) or address
    percent = DEPOSITS.get(answers.get("deposit"))
    # Kamra takes online payment in India only. So a deposit means the guest sends a request and the hotel accepts it
    # once the money arrives: an instant booking with a deposit would wait for an online payment and then expire.
    place["deposit_pct"] = percent or 0
    place["booking_mode"] = "Request to Book" if percent else "Instant"
    place["booking_payment_mode"] = "Advance percent" if percent else "Pay at hotel"
    place["advance_percent"] = percent or 0
    if percent:
        share = "full payment" if percent == 100 else f"a {percent}% deposit"
        place["house_rules"] = f"To confirm your stay we ask for {share} by Mobile Money. Send your request and we will contact you with the payment details."
    frappe.db.set_value("Property", business, place)
    print(f"  property details set: {', '.join(sorted(place))}")
    if percent:
        print(f"  deposit to confirm a stay: {percent}%, bookings arrive as requests")
    return {"kind", "address", "rooms", "roomTypes", "payments", "deposit", "securityDeposit"}


# the template a customer chose, the shared test site for it (none for newer templates) and what applies the answers
TEMPLATES = {"Creative services": ("photo.localhost", creative_services), "Food and drink": ("restaurant.localhost", food_and_drink),
             "Personal brand": ("", engagements), "Musicians and freelancers": ("", engagements),
             "Hotels and stays": ("", hotels_and_stays)}


def main(template: str, answers: dict, business: str, own_site: str) -> None:
    shared_site, apply = TEMPLATES[template]
    site = own_site or shared_site
    if not site:
        sys.exit(f"The {template} template has no shared test site. Use create_site.py to make the customer's own.")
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
    print("  not applied yet:", ", ".join(sorted(set(answers) - used - {"city"})) or "none")


sent = json.loads(base64.b64decode(sys.argv[2]))
main(sys.argv[1], sent["answers"], sent["business"], sys.argv[3] if len(sys.argv) > 3 else "")
