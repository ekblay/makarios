# Deploy plan: Makarios on DigitalOcean

Written 12 Dec 2026. Nothing here is built on a server yet. Everything below runs today only on the developer laptop.

## The shape

One server first. Customers do not get a server each. Each customer gets a **site**: its own database, its own address, its own users, sharing the server's code.

On the server:

- **nginx** takes all web traffic, handles HTTPS, and sends each request to the right place by domain name.
- **Makarios portal** (Node): signup, admin console, plan records (SQLite).
- **Frappe bench**: one site per customer, shared code.
- **MariaDB**: one database per site.
- **Redis**: cache and job queues.
- **Backups** go to storage outside the server (DigitalOcean Spaces).

Scaling later: a bigger server first, then a second server that takes new customers. Move a site between servers with `bench backup` and restore.

## How a new customer's site is made

1. Customer signs up in the portal, picks a template and answers the questions.
2. Admin presses Create site (later: automatic after payment).
3. `bench new-site`, install the template's apps, apply the answers, send the owner a set-password link.
4. Site is live at `<name>.<our domain>`. A customer's own domain is pointed later (see `dev/README.md`, "Pointing a customer's own domain").

## Server created

12 Dec 2026: droplet `makarios-1` (Amsterdam, ams3; 2 vCPU, 4 GB, 80 GB, Ubuntu 24.04, weekly backups on), address 178.62.198.117, tag `makarios`. SSH key `~/.ssh/makarios_do` on the developer laptop, registered as `makarios-deploy`. About $28.80 a month.

## What the user must do

- [x] Create the droplet and SSH key (done 12 Dec).
- [ ] Choose the main domain for customer sites and point a wildcard `*.domain` A record at the droplet.
- [ ] Create a DigitalOcean Spaces bucket and keys for backups.
- [ ] Choose an email sender (see "Email" below) and share its credentials.

## Work to do, in order

### 1. Server base
- [x] Firewall: allow only 22, 80, 443 (done 13 Dec). SSH by key only, password login off. fail2ban and automatic security updates on.
- [x] Non-root user `makarios` with sudo, key login (done 13 Dec).
- [x] Redis 7 and nginx installed, listening and running. Redis and MariaDB listen on the server only.
- [x] MariaDB 11.8 (utf8mb4, local only) and Node 24 with yarn installed (done 13 Dec), matching dev.
- [x] Python 3.14 installed with uv.
- [x] MariaDB root password set (kept on the server in `~/.secrets/`, not in the repo) and the server rebooted onto the new kernel (done 13 Dec).

### 2. Bench
- [x] Bench at `/home/makarios/frappe-bench` with the same versions as dev (done 13 Dec): frappe 16.65.0, erpnext 16.63.0, payments 16.0.2, crm 16.8.0, builder 1.40.1, ury, frappe_paystack, frappe_whatsapp and kamra 2.8.9, all at the dev commits.
- [x] `makarios_core` copied from the laptop (the repo is not pushed) and linked into the bench. Until the repo is pushed, updates are copied by hand.
- [x] Throwaway site on the server (13 Dec): company setup, Kamra and `makarios_core` installed, 11 `makarios_core` tests passed, login and `/kamra/book` answered 200. Memory use with one site served: 1.1 GB of 3.8 GB. Site deleted afterwards.
- [x] Production mode (14 Dec): supervisor runs web, workers, scheduler and socketio (3 web workers, the system Redis, no bench Redis); nginx routes by site name (`dns_multitenant`). Everything restarts on boot.
- [ ] Note: `dev/prepare_site.py` runs its setup the moment it is imported; the server check had to read it as text. Worth a `__main__` guard when provisioning is rewritten.
- [ ] Production mode: supervisor processes (web, workers, scheduler), nginx config from `bench setup nginx`.
- [x] HTTPS for now: one Let's Encrypt certificate per site, issued with the nginx method, account registered without an email, renewal tested with a dry run (14 Dec). Temporary names `<name>.178-62-198-117.sslip.io`. If sslip.io is rate-limited the site stays on http.
- [ ] With our own domain: one wildcard certificate (DNS challenge) instead, and the base name changes (`MAKARIOS_SITE_BASE`, `app.` host, nginx portal file).

### 3. Portal
- [x] Portal built and running under systemd (`makarios-portal`) behind nginx at `https://app.178-62-198-117.sslip.io` (14 Dec). Secrets are in `~/.secrets/portal.env` on the server.
- [x] `dev/create_site.py` runs bench commands directly on the server when `MAKARIOS_BENCH` is set, names sites `<name>.<MAKARIOS_SITE_BASE>`, and publishes each with nginx and HTTPS. Tested end to end with a signup through the live portal: the hotel site was built, answered on HTTPS and its booking page showed the hotel's name. Test data deleted afterwards.
- [ ] Create the real administrator login (needs the admin email) and test the admin console's Create site button on the server. Only the script was tested, not the button.
- [ ] Copy portal and dev changes to the server by hand until the repo is pushed.
- [x] No dev passwords or seed data on the server: demo mode is off, passwords are random and stay on the server in `~/.secrets/`.
- [ ] The portal runs as the same user as the bench, which has passwordless sudo (needed to reload nginx and issue certificates). Narrow it to the few commands needed.

### 4. Backups
- [ ] Nightly `bench backup --with-files` for every site, copied to Spaces.
- [ ] Keep portal `makarios.db` in the same backup.
- [ ] Restore test: rebuild one site from a backup on a clean bench and confirm it opens.

### 5. Email
- [ ] Pick a sender (a transactional email service). Set SPF and DKIM on our domain.
- [ ] Wire it into the bench (password links, receipts, booking confirmations).
- [ ] Customers' own sending domains are out of scope for now.

### 6. Payments
- [ ] Paystack: each hotel enters its own keys. Webhook address is `https://<site address>/...`, which the server provides.
- [ ] Test with Paystack test keys before any live key.
- [x] Billing for Makarios subscriptions is a separate piece (section 7).

### 7. Subscriptions and storage limits
Portal billing through Paystack is built and tested against a fake Paystack (`portal/src/paystack.ts`, routes in `portal/server.ts`). It is not on the server yet.
- [x] Decision: Paystack recurring plans, one monthly plan per amount (plan price plus monthly add-ons), created the first time an amount is used.
- [x] Checkout, return-page verification, signed webhook (charge.success, subscription.create, invoice.payment_failed, subscription.disable and not_renew), repeat deliveries ignored, cancel and resume call Paystack.
- [ ] Put the code on the server and set `PAYSTACK_SECRET_KEY` (test key first) in `~/.secrets/portal.env`, plus `PORTAL_URL=https://app.<domain>`. `PAYSTACK_API_URL` is only for tests.
- [ ] In the Paystack dashboard (test mode) set the webhook to `https://app.178-62-198-117.sslip.io/api/paystack/webhook`. Change it when the real domain exists.
- [ ] Run a test payment with Paystack's test card or Mobile Money number, confirm the portal shows it as paid, then cancel and resume.
- [ ] Known gaps, by choice for now: the 14-day trial is not carried into Paystack (paying starts billing at once). Changing add-ons after paying needs the owner to pay the new amount from the billing screen, which replaces the old subscription. A cancel at period end keeps the status, and nothing yet ends access when the month runs out. A failed payment shows as PAST_DUE in the admin console, and nothing pauses the workspace automatically.
- [ ] Measure storage per site; warn then restrict at the plan limit.
- [ ] Suspend a site on non-payment (disable, do not delete).

### 7b. AI website builder (test in progress)
Customers design their website with Frappe Builder's built-in AI assistant, paid for with credits.
- [x] Portal AI gateway (`portal/src/aiGateway.ts`): each site gets its own key, the real provider key stays on the portal, requests stop when the balance is empty, and each answer's cost comes off the balance. Tested against a fake provider.
- [x] Sites connect to it through Builder's own gateway setting. Verified on a throwaway site (`aitest.localhost`): Builder lists our model, shows the credit balance, and uses the gateway.
- [ ] Add `AI_UPSTREAM_KEY` (provider key) to `~/.secrets/portal.env`. Optional: `AI_UPSTREAM_URL` (default Anthropic's OpenAI-compatible endpoint), `AI_MODELS`, `AI_PRICES` (dollars per million tokens, `model:in:out`), `AI_CREDITS_PER_USD` (default 100).
- [ ] Live test: upload photos, prompt a site, measure the cost per prompt, test the copy-this-website step, test publishing.
- [ ] Set real model prices in `AI_PRICES`, then decide credit packs and the monthly allowance per plan, and sell packs through Paystack.
- [ ] Spending cap at the provider as a backstop.
- [ ] Portal screen: "Build my website" button; media upload; credits shown (balance already appears on the billing screen).
- [ ] Delete the throwaway site `aitest.localhost` and its test business when done.

### 7c. Static files and permissions
- [x] The bench folder is private to the `makarios` user, so nginx could not read any site's scripts or stylesheets (every page showed blank). Fixed 21 Dec with ACLs: nginx (www-data) may walk the folders and read only each app's `public` folder, `sites/assets` and each site's `public` folder. Site settings, private files and secrets stay unreadable to it. New sites get the same ACL in `dev/create_site.py`. After any server rebuild, recheck with `sudo -u www-data test -r` on a built asset and expect it to fail on `site_config.json`.
- [x] Fixed 25 Dec: a chosen deposit now makes bookings arrive as requests that the hotel accepts once the Mobile Money deposit lands (Kamra collects online only in India, so an instant booking with a deposit would expire unpaid). The city is no longer repeated in the address. Verified on the demo hotel: request, then accept, ends Confirmed.
- [ ] Booking page still has no photos (initials banner).
- [ ] Later: take the deposit online through Paystack on the booking page, which needs a Ghana gateway in Kamra's country pack.

### 8. Operations
- [ ] Uptime check on the portal and one site; alert by email or phone.
- [ ] Disk, memory and database size alerts.
- [ ] Monthly security updates and a written upgrade routine for Frappe.
- [ ] Measure memory per site on the real server, then set how many customers fit per server.

### 9. Before the first real customer
- [ ] Accountant confirms Ghana tax settings (15% VAT, 2.5% NHIL, 2.5% GETFund) for hotels.
- [ ] Hotel template: apply the remaining answers (booking, food, housekeeping), tourism levy rate, then remove the "being built" label.
- [ ] Kamra: do not rebrand a modified copy (trademark).
- [ ] Look into the console error "An unknown error occurred when fetching the script" on the Kamra booking page.
- [ ] Terms of service and privacy notice for customers. Drafts are in `docs/legal/` and need review: fill every [bracket], decide the refund policy and the trial, have a Ghanaian lawyer read them, check the Data Protection Commission registration, then publish them on the site and link them from sign-up.

## Known risks

- Shared server: one busy customer can slow the others.
- Domain pointing is manual until automated; each takes a few minutes plus waiting for DNS.
- One server is a single point of failure until a second one exists. Backups and a tested restore are what protect us meanwhile.

## 7d. File storage (DigitalOcean Spaces)

Uploaded files live in the private bucket `makarios-files-777855` (ams3, $5 a month for 250 GB). The server mounts it at
`/mnt/spaces` (`dev/spaces/setup.sh`), and each site's `public/files` and `private/files` are links into it
(`dev/spaces/link_site.sh`, run by `create_site.py` for new sites). The server's key can only read and write that bucket.

Checked on the demo hotel site: upload, public download, private file refused without a login, nginx can read private
files, deletion reaches the bucket, and other server accounts cannot open the mount.

Open:

- A signed-in download of a private file has not been tried end to end.
- `bench backup --with-files` would archive the links, not the files. Settle this when backups are set up.
- Dropping a site leaves its files in the bucket.
- Plan storage limits are still not enforced.

## 7e. One sign-in

The owner signs in to the portal only. **Open workspace** (and "Sign in with Makarios" on a site's login page) goes to
`/open-site`, which asks the portal for a pass: signed for that one site, good for 60 seconds and one use. The site
(`makarios_core/sso.py`) checks it and starts the owner's session. The key for each site is derived from
`SESSION_SECRET` and the business id, so **changing `SESSION_SECRET` means setting `makarios_sso_secret` again on every
site**. Every template now installs `makarios_core`.

Limits: owners only (teammates have no portal accounts yet), and logging out of the portal does not end a site session.
The invite link still works for anyone who wants a separate site password.
