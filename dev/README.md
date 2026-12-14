# Local test environment

Two throwaway Frappe 16 sites in containers. Every password here is a local test value.

## First build

```bash
colima start makarios --cpu 6 --memory 8 --disk 80
```

```bash
docker compose -f dev/docker-compose.yml up -d
```

```bash
docker compose -f dev/docker-compose.yml exec -T bench bash -ls < dev/setup.sh
```

```bash
docker compose -f dev/docker-compose.yml exec -T bench bash -ls < dev/wizard.sh
```

```bash
docker compose -f dev/docker-compose.yml exec -T bench bash -lc 'cd /workspace/frappe-bench && bench --site restaurant.localhost execute frappe.client.insert --kwargs "{\"doc\":{\"doctype\":\"Branch\",\"branch\":\"Kofi Kitchen\",\"user\":[{\"user\":\"owner@restaurant.localhost.test\"}]}}" && bench --site restaurant.localhost seed-demo-data'
```

```bash
docker compose -f dev/docker-compose.yml exec -T bench bash -lc 'cd /workspace/frappe-bench/sites && ../env/bin/python -' < dev/seed.py
```

```bash
docker compose -f dev/docker-compose.yml restart bench
```

## Use

- Photography: http://photo.localhost:8000 (leads at `/crm`)
- Restaurant: http://restaurant.localhost:8000 (back office at `/ury`, order screen at `/pos`)
- Log in as `Administrator` with the `--admin-password` value in `setup.sh`.

## Apply a customer's answers

Sets up a test site from the answers a business gave in the portal. The site is shared, so this is a test of the setup, not a site per customer.

- Photography: packages become priced items, payment choices become payment options, and the deposit becomes the payment terms.
- Restaurant: dishes become the menu on the order screen, the table count sets how many tables are in use, and payment choices are offered at the till.

```bash
python3 dev/apply_setup.py "Bright Frame"
```

## A site for each customer

Creates a new site named after the business (for example `bright-frame.localhost`), with its own company, and sets it up from the customer's answers. It takes a few minutes the first time, and running it again reapplies the answers.

```bash
python3 dev/create_site.py "Bright Frame"
```

Personal brand sites also get `frappe_whatsapp` and our own `makarios_core`. The first run copies `apps/makarios_core` into the containers and restarts the bench container once.

In the portal, **Create site** on a customer's page in the admin console runs the same command. It only works with the portal running in development on the machine that has the containers.

Restaurant dishes are sold without counting stock, and the till takes payment without printing a bill first.

## Pointing a customer's own domain

For now customers buy and own their domain at any registrar, and we do the pointing by hand. Nothing here is automated.

1. Ask the customer for the exact domain they want (for example `sunrisestay.com`) and whether they want `www` as well.
2. The customer, at their registrar's DNS page, adds an **A record** for the domain (and one for `www`) pointing at our server's public IP. Do not let them add an AAAA record unless the server has IPv6.
3. Check it has spread before going on. It can take minutes to a day:
   ```bash
   dig +short sunrisestay.com
   ```
   The answer must be our server's IP.
4. On the server, in the bench folder, attach the domain to the customer's site:
   ```bash
   bench setup add-domain sunrisestay.com --site sunrise-guest-house.example.com
   bench setup nginx --yes && sudo systemctl reload nginx
   ```
5. Issue the HTTPS certificate once step 3 passes. Let's Encrypt cannot check a domain that does not yet point here:
   ```bash
   sudo bench setup lets-encrypt sunrise-guest-house.example.com --custom-domain sunrisestay.com
   ```
6. Open `https://sunrisestay.com` and the booking page `/kamra/book` and check both load without a certificate warning.
7. Certificates renew on their own through a cron job that `lets-encrypt` sets up. Check it exists with `sudo crontab -l`.

If the customer's registrar offers it, they can instead use a **CNAME** from `www` to our site's name. The bare domain still needs the A record.

Email on the domain (for example `hello@sunrisestay.com`) is a separate service and is not covered here.

On the production server the same scripts run the bench directly, with `MAKARIOS_BENCH` (the bench folder), `MAKARIOS_SITE_BASE` (the name every site hangs under) and `DB_PATH` set. See [docs/deploy-plan.md](../docs/deploy-plan.md).

## Stop, start, remove

```bash
colima stop makarios
```

```bash
colima start makarios && docker compose -f dev/docker-compose.yml up -d
```

This deletes the machine and every test site in it:

```bash
colima delete makarios
```
