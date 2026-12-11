# Compatibility test results

Run on 11 December 2026, on an Apple silicon Mac using Colima. Not finished.

## Versions

| App | Ref | Commit |
|---|---|---|
| frappe | v16.65.0 | 314dec450f57 |
| erpnext | v16.63.0 | 316a03a7b660 |
| payments | v16.0.2 | b51f7a9887e1 |
| crm | v16.8.0 | b625726a5a02 |
| builder | v1.40.1 | 1ecc0a51c50e |
| ury | version-16 | a3467bf80a5e |
| frappe_paystack | version-16 | 9562e6a134af |

Python 3.14, Node 24, MariaDB 11.8. `ury` and `frappe_paystack` are branches: pin these commits.

## Passed

- Both app sets install on version 16.
- First-time setup completes for Ghana with GHS.
- Photography: desktop and CRM load.
- Restaurant: URY back office and order screen load with sample orders in GHS.

## Needed fixing

The template engine will have to do these.

- Stylesheets were missing after the first build. `setup.sh` now rebuilds them.
- URY requires a user on the Branch, and its order screen admits only listed users.
- The CRM showed rupees until its own currency was set.
- The CRM opens with its own setup screens and sample data.
- URY's demo loader could not create past sales, and skips profit and loss without the HR app.

## Not tested yet

- Taking an order through to the kitchen screen, payment, stock and day close
- Enquiry to quote, deposit and balance
- Behaviour when the internet drops
- Paystack checkout and Mobile Money (needs a test key)
- Website pages in Builder
