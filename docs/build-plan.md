# Makarios build plan: photography and restaurant templates

Written 11 December 2026. Ghana first.

## What we are proving

On a fresh Frappe site, picking a template and answering a short questionnaire gives a business something it can run the same day.

## How a template works

One shared Frappe app does the setup. Each template adds only what is specific to it.

| App | Holds |
|---|---|
| `makarios_core` | Questionnaire, applying a template, Ghana settings, branding, roles |
| `makarios_photography` | Booking record, packages, shoot fields, pipeline |
| `makarios_restaurant` | Restaurant settings on top of URY, sample menu, roles |

A template is data: the apps to install, the questions to ask and the setup steps. The core app has no `if photography` branches (spec section 3.4). Running a template twice must not create duplicates, so a failed setup can be retried.

## Apps per template

| App | Photography | Restaurant | Notes |
|---|---|---|---|
| ERPNext (GPL) | Yes | Yes | Quotes, invoices, accounts, stock |
| Frappe CRM (AGPL) | Yes | No | Enquiries and pipeline |
| Frappe Builder (MIT) | Optional | Optional | Website |
| URY (AGPL, community) | No | Yes | Table orders, POS, kitchen screen. Has a version-16 branch; latest release is a beta |
| payments (MIT) + frappe_paystack (MIT, community) | Yes | Yes | Paystack is not in the official payments app |

## Ghana settings (both templates)

- Currency GHS, time zone Africa/Accra.
- Tax template for VAT-registered businesses: VAT 15%, NHIL 2.5% and GETFund 2.5% on the same base, shown as separate lines. No tax for businesses that are not registered.
- Our own chart of accounts: I found no Ghana chart in ERPNext's verified set.
- Each business connects its own Paystack account to collect from its customers. This is separate from what it pays Makarios.
- Have an accountant confirm the rates, the tourism levy for restaurants, and whether certified e-invoicing (GRA E-VAT) applies before any real business issues invoices.

## Photography template

Flow: enquiry, quote, deposit, booking, reminder, shoot, balance, review.

| Need | How |
|---|---|
| Enquiries and stages | Frappe CRM, with the spec's stages (section 12.4) |
| Packages and quotes | ERPNext items and quotations |
| Deposit and balance | ERPNext payment terms and Paystack |
| Bookings and calendar | **Build:** a Booking record with a calendar view |
| Shoot details | **Build:** fields from spec section 12.5 |
| Reminders | Frappe email notifications; WhatsApp later |
| Website | Builder: portfolio, packages, enquiry form that creates a lead |

Questions: business name and logo; shoot types; packages and prices; deposit percentage; when the balance is due; team members; VAT registered; want a website, and which style.

Done when: a website enquiry becomes a lead, is quoted, pays a test deposit, shows on the calendar, and the balance is invoiced and paid.

## Restaurant template

Flow: order, kitchen, serve, bill, payment, stock, day close.

| Need | How |
|---|---|
| Tables, orders, bills | URY |
| Kitchen screen and tickets | URY |
| Menu and recipes | URY and ERPNext bills of materials |
| Ingredient stock and purchasing | ERPNext |
| Cash, card and MoMo at the till | POS payment modes; Paystack for online collection |
| Day close | URY shift opening and closing |
| Website | Builder: menu, hours, location, contact |

Questions: table service, counter or takeaway; number of tables; kitchen stations; menu categories and items; track ingredient stock; staff and roles; VAT registered; want a website.

Done when: a table order reaches the kitchen screen, is billed with the correct tax, is paid by cash and by test MoMo, reduces ingredient stock, and appears in the day close.

Not in the first version: delivery platforms, online ordering and reservations.

## Admin console

Where Makarios staff run the business. Customers never see it. The spec calls it a first-class product (sections 15 to 18).

It runs from its own control site, separate from every customer site, and holds the record of who the customers are, what they pay and where their sites live. The prototype's admin screens are the starting design.

| First version | Does |
|---|---|
| Customers | Find a customer, see their business, template, site and status, add an internal note |
| Plans and subscriptions | Plans priced per country, trials, change plan, extend a trial |
| Payments to Makarios | Paid, failed and retried payments, kept apart from what customers collect from their own customers |
| Sites | Create from a template, retry a failed setup, suspend, reactivate, see the last backup |
| Storage and limits | Space and users used by each site against its plan |
| Staff and audit | Staff roles, and a record of every admin action |

Suspending, restoring and plan changes ask for confirmation and are recorded. Money in different currencies is never added together.

Later: support tickets, analytics and growth charts, editing templates, managing servers and domains, country packs beyond Ghana.

Done when: staff can take a test customer from sign-up to a working site, see its payment and storage, suspend it and bring it back, with each action in the audit record.

## Order of work

0. **Compatibility test.** Install both sets of apps on version 16 and run both flows by hand. Check that CRM, URY and frappe_paystack work together, and what URY does when the internet drops.
   - Done when: both flows run, or we have named what breaks.
1. **Core app and Ghana settings.**
   - Done when: one command sets up an empty site with the right currency, accounts, tax and roles.
2. **Photography template.** It goes first because it depends least on community apps.
3. **Restaurant template.**
4. **Provisioning script** on one DigitalOcean server: new site, apps, template, web address, daily backup, and a tested restore.
5. **Admin console.** Its own piece of work, built on the provisioning script. See "Admin console".
6. **Connect the customer portal.** Replace the prototype's backend with calls to Frappe, add both templates and their questionnaires, and remove the school defaults.

## Risks

- **Offline use.** URY's description says its POS has an offline mode, but a code search turned up little to support that. Treat it as unproven until step 0. A restaurant cannot stop selling when the internet drops.
- **URY maturity.** Its own notes warn that compatibility is not guaranteed yet. Pin an exact version.
- **Community Paystack app.** Review its code before it touches real money.
- **Licences.** CRM and URY are AGPL: if you change them and offer them as a service, you must offer your changes' source to its users.
- **Spec difference.** The spec lists restaurants as a later vertical and excludes full accounting and restaurant POS from the first build (sections 4.3 and 61). This plan overrides both.

## To decide

- Is the control site our own app, or built on Frappe's hosting manager, Press (AGPL)? Compare before step 4, since it decides how sites are created.
- Do the admin screens stay in React, or use Frappe's own desk for the first version?
- What each plan includes: price, users and storage.
- What kind of restaurant is first: table service, or counter and takeaway?
- One real photographer and one real restaurant willing to try it. Their answers should shape the questionnaires.
