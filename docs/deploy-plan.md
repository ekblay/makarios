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
- [ ] Production mode: supervisor processes and nginx for the bench.
- [ ] Note: `dev/prepare_site.py` runs its setup the moment it is imported; the server check had to read it as text. Worth a `__main__` guard when provisioning is rewritten.
- [ ] Production mode: supervisor processes (web, workers, scheduler), nginx config from `bench setup nginx`.
- [ ] Wildcard HTTPS certificate for `*.domain` (DNS challenge), renewal automated.

### 3. Portal
- [ ] Build the portal and run it under a process manager (systemd) behind nginx.
- [ ] Production secrets in environment variables, not in the repo.
- [ ] Replace the Docker-based `create_site.py` with a version that runs bench commands directly on the server. Test it by making a real site end to end.
- [ ] Remove all dev test passwords and seed data.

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
- [ ] Billing for Makarios subscriptions is a separate piece (below).

### 7. Subscriptions and storage limits (not built)
- [ ] Decide how customers pay us (Paystack subscriptions or invoices).
- [ ] Portal records the plan today but nothing charges or enforces it.
- [ ] Measure storage per site; warn then restrict at the plan limit.
- [ ] Suspend a site on non-payment (disable, do not delete).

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
- [ ] Terms of service and privacy notice for customers.

## Known risks

- Shared server: one busy customer can slow the others.
- Domain pointing is manual until automated; each takes a few minutes plus waiting for DNS.
- One server is a single point of failure until a second one exists. Backups and a tested restore are what protect us meanwhile.
