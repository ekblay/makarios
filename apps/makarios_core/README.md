# makarios_core

The part every customer site gets, whatever the template. For now:

- WhatsApp senders are stored with a leading plus, so the CRM can match them to an enquiry (see `makarios_core/whatsapp.py`).

Install it after `frappe_whatsapp` and `crm`. Template-specific setup stays in `dev/prepare_site.py` until it moves here.
