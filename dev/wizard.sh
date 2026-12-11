#!/usr/bin/env bash
# Completes first-time setup on both test sites with throwaway local test values.
#   docker compose -f dev/docker-compose.yml exec -T bench bash -ls < dev/wizard.sh
set -euo pipefail
cd /workspace/frappe-bench

run() {  # site company abbreviation
  bench --site "$1" execute frappe.desk.page.setup_wizard.setup_wizard.setup_complete --kwargs "{'args': {
    'language': 'English', 'country': 'Ghana', 'timezone': 'Africa/Accra', 'currency': 'GHS',
    'company_name': '$2', 'company_abbr': '$3', 'chart_of_accounts': 'Standard',
    'fy_start_date': '2026-01-01', 'fy_end_date': '2026-12-31', 'setup_demo': 0,
    'full_name': 'Test Owner', 'email': 'owner@$1.test', 'password': 'Makarios-local-1'}}"
}
run photo.localhost "Ama Studio" AS
run restaurant.localhost "Kofi Kitchen" KK
