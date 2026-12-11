#!/usr/bin/env bash
# Builds the bench inside the dev container and creates the two test sites.
# Run from the repository root:
#   docker compose -f dev/docker-compose.yml exec -T bench bash -s < dev/setup.sh
set -euo pipefail

BENCH=/workspace/frappe-bench

sudo chown frappe:frappe /workspace

if [ ! -d "$BENCH" ]; then
  cd /workspace
  bench init frappe-bench --frappe-branch v16.65.0 --python "$(PYENV_VERSION=3.14.11 pyenv which python)" \
    --skip-redis-config-generation
fi
cd "$BENCH"

bench set-config -g db_host mariadb
bench set-config -g redis_cache redis://redis-cache:6379
bench set-config -g redis_queue redis://redis-queue:6379
bench set-config -g redis_socketio redis://redis-queue:6379
sed -i '/^redis/d' Procfile

get() {  # name url ref
  [ -d "apps/$1" ] || bench get-app --branch "$3" "$2"
}
get erpnext         https://github.com/frappe/erpnext              v16.63.0
get payments        https://github.com/frappe/payments             v16.0.2
get crm             https://github.com/frappe/crm                  v16.8.0
get builder         https://github.com/frappe/builder              v1.40.1
get ury             https://github.com/ury-erp/ury                 version-16
get frappe_paystack https://github.com/mymi14s/frappe_paystack     version-16
get frappe_whatsapp https://github.com/shridarpatil/frappe_whatsapp    master

echo "== installed app commits"
for a in apps/*; do echo "$(basename "$a") $(git -C "$a" rev-parse HEAD)"; done

site() {  # name apps...
  local s=$1; shift
  [ -d "sites/$s" ] || bench new-site "$s" --mariadb-root-password 123 --admin-password admin \
    --mariadb-user-host-login-scope='%'
  for a in "$@"; do bench --site "$s" install-app "$a"; done
}
site photo.localhost      erpnext payments frappe_paystack crm builder
site restaurant.localhost erpnext payments frappe_paystack ury builder

# bench init and get-app run before the cache is reachable, which leaves stale asset names behind.
bench build
for s in photo.localhost restaurant.localhost; do
  bench --site "$s" clear-cache
  bench --site "$s" clear-website-cache
done
redis-cli -u redis://redis-cache:6379 flushall

echo "Done. Next: wizard.sh, then seed-demo-data on the restaurant site, then seed.py."
