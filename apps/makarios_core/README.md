# makarios_core

The part every customer site gets, whatever the template. For now:

- WhatsApp senders are stored with a leading plus, so the CRM can match them to an enquiry (see `makarios_core/whatsapp.py`).

Install it after `frappe_whatsapp` and `crm`. Template-specific setup stays in `dev/prepare_site.py` until it moves here.

## Hotels: Ghana for Kamra

`ghana.py` is a country pack that Kamra picks up for any property whose country is Ghana: the cedi, Accra time, Mobile Money, VAT and levies, and Paystack as its payment gateway. `paystack.py` makes the payment links and reads the webhook. `kamra_setup.py` adds Mobile Money and Paystack to the option lists in Kamra's records, and runs on install and migrate. The tax rate is a default, and an accountant should confirm it.
