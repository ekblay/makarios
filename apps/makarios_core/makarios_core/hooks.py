app_name = "makarios_core"
app_title = "Makarios Core"
app_publisher = "Makarios"
app_description = "What every Makarios site needs on top of Frappe, whatever its template."
app_email = "hello@example.com"
app_license = "mit"

doc_events = {
    # runs before the CRM's own validate hook, which is the one that looks the sender up
    "WhatsApp Message": {"before_validate": "makarios_core.whatsapp.add_plus"},
}
