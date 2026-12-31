# Decisions

| Date | Decision |
|---|---|
| 2026-12-11 | Photography and restaurants are the first two templates. This overrides the spec's launch scope. |
| 2026-12-11 | Frappe version 16, with one working template on a real site before more portal work. |
| 2026-12-11 | Keep the React screens and replace the prototype's backend with Frappe. |
| 2026-12-11 | Restaurants build on URY, pending the compatibility test. |
| 2026-12-11 | The admin console is its own piece of work, covering customers, subscriptions, payments, sites and storage. |
| 2026-12-11 | Three plans: Website, Solo and Business. Storage beyond the plan is charged to the customer. Plan prices (GHS 99, 299, 499 a month) are proposals until costed. |
| 2026-12-31 | Prices are Website GHS 149, Solo GHS 400 and Business GHS 800 a month (replacing 99, 299, 499). Business includes one setup and one training session. Monthly AI website credits: 100, 300 and 600, for businesses that have paid; a trial gets 30 once. Files move to DigitalOcean Spaces. |
| 2026-12-31 | Replaces the line above. Launch prices: Website GHS 149, Solo GHS 349, Business GHS 699 a month. Business: up to 5 people, Instagram and Messenger included, 800 AI credits, 50 GB, one setup and one training session. Solo team add-on GHS 250 for up to 3 people. 500 AI credits GHS 120 once, added by staff after payment. |
| 2026-12-11 | Add-ons are bought inside the customer portal: extra storage GHS 40 per 10 GB a month, team access GHS 150 a month, setup help GHS 300 once, training GHS 200 once. Confirmed. |
| 2026-12-11 | The setup questions for photography and restaurants are confirmed. They live in `portal/src/onboarding/questions.ts`. |
| 2026-12-11 | Next templates, in proposal: personal brand, musicians and freelancers, hotels and hospitality. See `templates-next.md`. |
| 2026-12-11 | Instagram and Messenger are an add-on, not part of any plan: GHS 120 a month, Solo and Business only. The price is a proposal. Staff connect the accounts, so it also appears as a request. |
| 2026-12-11 | The home page trust line says "Value for money" instead of "Priced in cedis". |
| 2026-12-11 | Personal brand is the third template. Built on a test site with an Engagement record and its own questions. Engagements are a custom record created by the site setup for now, not yet a Makarios app. |
| 2026-12-11 | `apps/makarios_core` exists, holding what every site needs whatever the template. For now it only stores WhatsApp senders with a leading plus. Server scripts stay off. |
| 2026-12-11 | Musicians and freelancers is the fourth template, on the same engine as personal brand. Templates carry tags and the Templates page filters by them. Stored template names are unchanged. |
| 2026-12-11 | Templates are named for what the business does, not the trade: Photography is now Creative services, Restaurant is now Food and drink. Hard rename with no alias, since nothing is live. Existing records and old answers were migrated. |
| 2026-12-11 | The hotel template is called Hotels and stays. Portal side done and marked as being built. Kamra (Apache-2.0, Frappe 16) was downloaded with approval and tried on a made-up guest house: rooms, booking, check-in and the public booking page work. Then built in makarios_core: a Ghana pack (Mobile Money, 20% default VAT and levies, pending an accountant) and a Paystack deposit link, tested in test mode only. Still marked as being built. |
| 2026-12-11 | Domains: for now customers buy and own their domain at any third-party registrar, and we do the DNS pointing and HTTPS by hand. No domain purchase or self-service connect step is being built yet. |

## Open

- What the server costs per customer, and whether the plan prices cover it.
- Is the first restaurant table service, or counter and takeaway?
- One monorepo with linked apps, or one repository per app?
- Our own control site, or Press, for managing customer sites?
- Does URY work offline well enough for a restaurant?
