def add_plus(doc, method=None) -> None:
    """Writes an incoming sender with a leading plus.

    Meta sends a sender as digits only, such as 233244000111. The CRM only matches a number written in
    international form, so without the plus a customer's messages never appear beside their enquiry.
    """
    sender = doc.get("from") or ""
    if doc.type == "Incoming" and sender and not sender.startswith("+"):
        doc.set("from", f"+{sender}")
