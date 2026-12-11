"""Changes Kamra's records so the Ghana pack's choices exist on them. Safe to run again."""

import frappe
from frappe.custom.doctype.property_setter.property_setter import make_property_setter

# doctype, field: where Kamra lists payment modes as a fixed set of options
MODE_FIELDS = [("Folio Payment", "mode"), ("POS Order", "payment_mode"), ("Banquet Receipt", "mode"), ("Cashier Transaction", "mode")]
ADDED = {"Mobile Money"}
GATEWAYS = ("Payment Gateway Settings", "gateway", {"Paystack"})


def with_options(current: str, extra: set) -> str:
    """The options with each extra one added before the last 'Other', if there is one."""
    options = current.split("\n")
    for name in sorted(extra):
        if name not in options:
            options.insert(options.index("Other") if "Other" in options else len(options), name)
    return "\n".join(options)


def run() -> None:
    if not frappe.db.exists("DocType", "Folio Payment"):
        return
    for doctype, field in [*MODE_FIELDS, GATEWAYS[:2]]:
        extra = GATEWAYS[2] if doctype == GATEWAYS[0] else ADDED
        current = frappe.get_meta(doctype).get_field(field).options or ""
        wanted = with_options(current, extra)
        if wanted != current:
            make_property_setter(doctype, field, "options", wanted, "Text")
    frappe.clear_cache()
