# Next three templates

Proposals, not yet built. Photography and restaurants stay first; see `build-plan.md` for how a template works (apps, questions and setup steps as data).

## 1. Personal brand: speakers, pastors, public figures

**Built and tried on a test site.** Engagement record, calendar, pipeline, an Itinerary page, deposits, payments, conversation sources, and WhatsApp.

WhatsApp: the Frappe WhatsApp app (version 1.0.12, branch `master`, claims support for Frappe 14 to 17) installs on version 16 and the CRM recognises it. Two facts from trying it:
- Meta sends a sender's number as digits only, and the CRM can only match a number written with a leading plus. Without help, a message never lands beside its enquiry. `apps/makarios_core` fixes it with a small hook, and a message from `233244000111` now attaches to the lead whose mobile is `+233244000111`. This is the first thing in our own app.
- Nothing is sent or received until the customer gives us their WhatsApp Business account details from Meta. I tested with a stand-in account and a made-up message, not Meta's servers. Receiving needs a public address for Meta's webhook, which a laptop does not have.
- A server script would have been simpler, but turning those on is a bench-wide setting and every owner is a System Manager on their own site, so it was not worth the risk.

What they need, in the order they said it: an itinerary, a website, and one place where conversations from WhatsApp and elsewhere land.

| Need | How | Status |
|---|---|---|
| Website | Builder, as in photography | Proven |
| Itinerary | A new record, "Engagement": event, host, venue, date and time, travel and stay, fee, deposit, status. Shown as a calendar and a pipeline. Same shape as the photography booking | We write it (`makarios_personal_brand`) |
| Enquiries and conversations | Frappe CRM, where each person becomes a lead with their messages beside them | CRM installed |
| WhatsApp | The separate Frappe WhatsApp app, which CRM's own code already looks for | To test. Needs the customer's WhatsApp Business account with Meta |
| Email | CRM's own email | Built in |
| Instagram and Messenger | Nothing built into Frappe CRM. A third-party app exists (ClefinCode Chat). Sold as an add-on, "Instagram and Messenger", GHS 120 a month (a proposal), on Solo and Business | The add-on is in the portal. Connecting the accounts is still by hand, and the app is unverified |
| Deposit and fee payments | Mobile Money through Paystack, as in photography | Proven |

Honest limit: "pick up conversations from all those places" is WhatsApp and email first. Instagram and Messenger are an add-on the customer chooses, and a separate piece of work.

What was built: `dev/prepare_site.py` creates the Engagement record (event, status, type, dates, host, venue, fee, deposit, travel, stay), a calendar at `/desk/engagement/view/calendar/Engagement`, a pipeline board, and an Itinerary page linking them. The customer's answers add their fees as items, the payment options and deposit terms, one lead source per channel they use, and their engagement types. Not applied yet: role, who handles the diary, the WhatsApp Business answer, the website.

Questions asked: what they are known as (speaker, pastor, public figure); what they are booked for; fee or free-will offering; deposit; whether they have a manager; which channels people reach them on; whether they have a WhatsApp Business account.

## 2. Musicians and freelancers

**Built and tried on a test site.** It runs on the same engine as personal brand: the Engagement record (a gig or a project), calendar, pipeline, deposits, payments, WhatsApp and the CRM. Only the questions and words differ: what you do, what work you take, your services and rates.

One template for both, since musicians book dates and freelancers book projects, and an engagement covers either. If freelancers who sell hours need something different, that comes later.

## 3. Hotels and stays

Named for what it covers: hotels, guest houses, lodges and short-term rentals. **Kamra was downloaded and tried on 2026-12-11. It works for rooms, bookings and check-in, with gaps for Ghana listed below, so the template stays marked "being built" on the website.**

What was tried (Kamra 2.8.9, `main` branch, commit 3e6c39c, Apache-2.0, on Frappe 16 beside ERPNext on one site):

| Check | Result |
|---|---|
| Install beside ERPNext | Works, if Kamra goes in after the company is set up. Kamra closes Frappe's own setup wizard on install, and ERPNext's company setup runs through that wizard, so installing it first fails. `dev/create_site.py` now installs Kamra last |
| Rooms and rates from the answers | Works. 2 room types and 12 rooms, rooms numbered from 101, nightly rates and the deposit percentage set. Applied by `hotels_and_stays` in `dev/apply_in_site.py`, which calls Kamra's `setup_property` |
| Book a stay and check in | Works from the desk. Two nights in a family suite priced at GHS 1,260 (GHS 1,200 plus 5% tax, see below) |
| Public booking page | Works at `/kamra/book`. A guest booked a room with no login. The policy was "Pay at the hotel", so no deposit was asked online |
| Kitchen and ERPNext stock clash | Already fixed by Kamra (its issue 131). Its kitchen records are now their own "Ingredient Ledger Entry", and ERPNext's stock ledger is untouched. Checked on the test site |
| Taking a deposit | Recorded, but **Mobile Money is not a payment mode.** The choices are Cash, Card, UPI, Bank Transfer and Other. I recorded it as Other with the reference |

Done on 2026-12-11 in `apps/makarios_core` (no change to Kamra itself):
1. **Mobile Money** is a payment mode on folios, restaurant orders, banquet receipts and the cashier, through a Ghana country pack (`ghana.py`) and an option added to Kamra's mode lists (`kamra_setup.py`, run on install and every migrate).
2. **Ghana tax.** The pack charges 20% by default (15% VAT plus 2.5% NHIL and 2.5% GETFund, with the COVID levy abolished from January 2026). Two nights at GHS 350 now come to GHS 840 and not the generic pack's 735. The tourism levy is named but its percentage is left to the hotel, because I found no source for its present rate. **An accountant must confirm all of this before real bills.**
3. **Paystack deposits.** A payment link on the hotel's own Paystack account (`paystack.py`), with a signed webhook at `/api/method/makarios_core.paystack.webhook`. Tried in test mode: a link was made, a signed payment was posted to the bill as a deposit, a repeat of the same event did not post twice, and a wrongly signed one was refused. **Not tried against Paystack itself**, because that needs the hotel's keys. The live call is written from Paystack's documented initialize endpoint and amounts go in pesewas.

Still open:
1. Answers not applied yet: how guests book, food for guests, and housekeeping.
2. The full bill at check-out was not tried, only deposits.
3. A hotel must enter its Paystack secret key and point Paystack's webhook at our address, which needs the live site to have a public address.
4. The levy percentage and a GRA-style tax invoice.
5. **Name.** Kamra's trademark terms say a changed copy offered as a service needs another name. We run it unchanged and do not rebrand it.

Syncing with Booking.com and similar is out of scope.

## Sources

- Frappe WhatsApp: https://docs.frappe.io/crm/whatsapp
- ERPNext hospitality: https://docs.frappe.io/erpnext/hospitality
- Kamra: https://github.com/Kamra-PMS/kamra-pms and https://cloud.frappe.io/marketplace/apps/kamra
- ClefinCode Chat: https://cloud.frappe.io/marketplace/apps/clefincode_chat

## Tags, and an idea for later

Templates carry tags (who they suit, what they switch on), and the Templates page filters by them. Photography and Restaurant were renamed to Creative services and Food and drink, so a videographer or a cafe does not think the template is not for them. The shared test sites keep their host names, photo.localhost and restaurant.localhost.

Thinking out loud, not planned: instead of a template per trade, an AI step could read what a business does and propose which building blocks it needs (bookings record, deposits, orders and kitchen, inbox, website). The safe shape is that it only picks from a fixed list of blocks, the owner confirms the proposal, and the same deterministic setup applies it. The tags and the shared engagement engine are the first step towards blocks.

## Whole-suite check, 12 Dec 2026

Passed: portal typecheck, build and behavioural checks; 11 `makarios_core` tests; all seven test sites answer; a full stay on the hotel site (book, check in early, two Mobile Money payments, check out) goes through at 3 nights x 720 with 20% tax, then rolled back.

Found, and what happened (fixed 12 Dec):
- Page title showed `{city}` and Location "null, null": the hotel now takes its city from signup and asks for a street address (optional). The title reads "in Cape Coast". With no address given, Kamra still prints "Cape Coast, null", so the address should be filled in.
- The ₵5,000 default security deposit: the hotel now answers "Refundable security deposit per booking" (0 = none) and the answer is always written, so Kamra's default never survives. The deposit line is gone from the booking page.
- Folio showed no charges at check-in: not a defect. Kamra posts each night at night audit and posts any remaining nights at check-out, so the folio fills in later. The desk's check-out sheet uses the same figure as the check-out check, so staff should read that, not the folio, before departure.
- An early arrival re-prices the stay and needs `confirm_price=1`: Kamra's own rule, left alone. The desk screen shows it.
- The portal running in the preview predates the hotel edits and needs a restart (not done yet).
