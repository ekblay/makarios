# Next three templates

Proposals, not yet built. Photography and restaurants stay first; see `build-plan.md` for how a template works (apps, questions and setup steps as data).

## 1. Personal brand: speakers, pastors, public figures

**Built on a test site, except WhatsApp.** Engagement record, calendar, pipeline, an Itinerary page, deposits, payments and conversation sources work. WhatsApp waits on installing the Frappe WhatsApp app. See the section below the table.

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

The photography template with different words, so it is cheap: bookings become gigs or projects, packages become rates, shoot fields become event or delivery fields. Build it as a second set of questions and labels on the same apps, not a new app, once the core has no photography wording in it (spec section 3.4).

Open: one template for both, or two? Musicians book dates and venues, freelancers sell hours and projects.

## 3. Hotels and hospitality

The biggest by far. A guest house and a 60-room hotel are different products, so the first question is which one first.

| Candidate | What we know |
|---|---|
| Kamra | Free and open source property management system for Frappe, version 16. Lists front desk, direct booking page, housekeeping, restaurant POS and folio billing |
| ERPNext's own Hospitality module | Rooms, reservations, invoicing from a reservation. Its documentation calls it early stage |
| Build our own | Only if both fall short |

Before committing: a compatibility test like the one done for URY (installs on version 16, a room can be booked and invoiced, a guest can book from the public page, Paystack takes the deposit). Check Kamra's licence and how recently it was updated. Ghana needs the tourism levy and VAT confirmed by an accountant. Syncing with Booking.com and similar is out of scope.

## Sources

- Frappe WhatsApp: https://docs.frappe.io/crm/whatsapp
- ERPNext hospitality: https://docs.frappe.io/erpnext/hospitality
- Kamra: https://cloud.frappe.io/marketplace/apps/kamra
- ClefinCode Chat: https://cloud.frappe.io/marketplace/apps/clefincode_chat
