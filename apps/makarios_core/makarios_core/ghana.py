"""Ghana, as a country pack for Kamra, the hotel app.

Kamra picks a pack from a property's country. Without one a Ghanaian hotel gets the generic pack: a flat 5%
tax and no Mobile Money. This one supplies the cedi, Accra time, Mobile Money and the Paystack gateway.

Tax: the standard rate is 15% VAT, and the NHIL and GETFund levies of 2.5% each now sit on top of it, which
makes 20% on a taxable supply. The COVID-19 levy was abolished from 1 January 2026. The rate is a default for
the property to override, not advice: have an accountant confirm it before real bills go out. The tourism
levy is left to the hotel to name and set, because we found no source for its present rate.

Sources (checked 2026-12-11): the EY and KPMG alerts on Ghana's 2026 VAT changes, and the GRA's notice.
"""

from decimal import Decimal

import frappe

DEFAULT_VAT = Decimal("20")
DEFAULT_CURRENCY = "GHS"
FX_CURRENCIES = ["USD", "GBP", "EUR", "NGN"]
DEFAULT_TIMEZONE = "Africa/Accra"
DEFAULT_NATIONALITY = "Ghanaian"
HOME_COUNTRY_ISO3 = "GHA"
ID_TYPES = ["Ghana Card", "Passport", "Driving License", "Voter ID", "Other"]
MOBILE_MONEY = "Mobile Money"
PAYMENT_MODES = ["Cash", "Card", "Bank Transfer", MOBILE_MONEY]
INSTANT_PAYMENT_MODES = [MOBILE_MONEY]
CASH_DENOMINATIONS = (200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1)
ROOM_LEVY_LABEL = "Tourism levy"
NOTICE_LANGUAGES = ["en"]
PAYMENT_GATEWAYS = ["Paystack"]


def payment_provider(gateway: str):
    from makarios_core import paystack
    return paystack


def _property_rate(property) -> Decimal:
    value = frappe.db.get_value("Property", property, "gst_rate_low") if property else None
    return Decimal(str(value)) if value else DEFAULT_VAT


def calculate_room_tax(property, room_type_doc, nightly_rate) -> Decimal:
    value = room_type_doc.get("tax_percent") if room_type_doc else None
    return Decimal(str(value)) if value else _property_rate(property)


def fnb_tax_rate(property) -> float:
    return float(_property_rate(property))


def services_tax_rate(property) -> float:
    return float(_property_rate(property))


def tax_rate_options(property) -> list:
    return [0, 15, 20]


def invoice_context(prop_doc) -> dict:
    return {
        "tax_label": "VAT and levies",
        "tax_id_label": "TIN",
        "service_code": None,
        "sac": None,
        "place_of_supply": prop_doc.get("city") or prop_doc.get("state"),
        "split": [("vat", Decimal("1"))],
        "footer": "Taxes and levies are shown on the bill. This is not a GRA tax invoice.",
    }


def locale(prop_doc) -> dict:
    currency = prop_doc.get("currency") or DEFAULT_CURRENCY
    symbol = (frappe.db.get_value("Currency", currency, "symbol") or "").strip() or f"{currency} "
    return {
        "currency_symbol": symbol,
        "locale": "en-GH",
        "currency": currency,
        "tax_label": "VAT and levies",
        "tax_id_label": "TIN",
        "tax_rates": tax_rate_options(prop_doc.get("name")),
    }
