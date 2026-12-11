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
