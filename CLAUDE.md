# Makarios

Template-based business systems on Frappe. A customer picks a template, answers a questionnaire, and gets a configured Frappe site. Ghana first, with Nigeria and Canada later.

## Where the truth is

In order, highest first:

1. This file and `docs/decisions.md`
2. `docs/build-plan.md`
3. `docs/product-spec.md`. It was written for a Replit build. Use it for product intent, brand, copy and data model, not for the stack, the first vertical or the build order.

## Current state

- `portal/` is a prototype: React 19, Vite, Express 5, SQLite. All state is one JSON row. Payments, domains, notifications and provisioning are simulated.
- `apps/` is empty. No bench has been set up and no Frappe code has been written.
- Next step is step 0 of the build plan, the compatibility test.

Never describe simulated behaviour as working.

## Layout and layering

- `apps/makarios_core`: questionnaire, template engine, Ghana settings, branding, roles
- `apps/makarios_photography`: bookings, packages, shoot fields
- `apps/makarios_restaurant`: settings on top of URY
- Template apps depend on `makarios_core`. Core never imports from a template app and has no branches on a business type.
- Browsers never receive Frappe API keys or payment secret keys.

## Product rules

- Makarios is for many kinds of business. No one template's wording or data may leak into shared screens or defaults.
- Customers never see Frappe terms such as bench, site or DocType.
- Do not use "Frappe" or "ERPNext" in product, company or domain names.
- Brand: spelled Makarios with a K.

## Frappe rules

- Never edit `frappe`, `erpnext`, `crm`, `builder` or `ury`. Extend through hooks, custom fields, fixtures and our own apps.
- Applying a template twice must not create duplicates.
- Schema and data changes to existing sites go through `patches.txt`.
- `frappe.get_all` skips permission checks and `frappe.get_list` applies them. Use `get_list` for anything a user asks for.
- Every `@frappe.whitelist()` method checks permissions itself. `allow_guest=True` needs a stated reason.
- `frappe.db.set_value` skips document validation and hooks. Use it only when that is intended.
- Do not call `frappe.db.commit()` inside a request handler.
- Long work such as creating a site goes through `frappe.enqueue`.
- Pin the version of every app we install.

## Money and personal data

- Confirm every payment server-side by webhook signature or provider verification, and handle repeat deliveries safely. A browser reaching a success page proves nothing.
- What a business collects from its customers and what it pays Makarios are separate flows with separate keys.
- Never log names, phone numbers, emails, card or Mobile Money details.
- Tax rates are configuration, not code, and need an accountant's confirmation before real use.

## Tests

Add or update tests with every behaviour change.

- Portal: `npm test` and `npm run build` inside `portal/`
- Frappe apps: see the `frappe-bench` skill

## Git

`main` is the integration branch. Work on a branch and open a pull request. This repository may be public, so no secrets, customer data or database files.
