"""Creates a customer's own test site on this machine and sets it up from their answers.

python3 dev/create_site.py "Bright Frame"      (business name or owner email)

The site is named after the business, for example bright-frame.localhost. Running it again
finishes anything that was left and reapplies the answers. It takes a few minutes the first time.
"""

import re
import sys

from apply_setup import apply, encode, find_account, in_bench, ready_customer

APPS = {
    "Photography": ["erpnext", "payments", "frappe_paystack", "crm", "builder"],
    "Restaurant": ["erpnext", "payments", "frappe_paystack", "ury", "builder"],
}


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    org = ready_customer(sys.argv[1])
    business, template = org["school"]["name"], org["school"]["type"]
    slug = re.sub(r"[^a-z0-9]+", "-", business.lower()).strip("-")
    if not slug:
        sys.exit("The business name needs at least one letter or number to name a site.")
    site = f"{slug}.localhost"
    sent = encode({"business": business, "email": find_account(sys.argv[1])[0], "owner": org["team"][0]["name"], "template": template})

    print(f"Creating {site}")
    # throwaway local test passwords, the same as the other test sites (see setup.sh)
    in_bench(f"[ -d sites/{site} ] || bench new-site {site} --mariadb-root-password 123 --admin-password admin --mariadb-user-host-login-scope='%'")
    for app in APPS[template]:
        in_bench(f"bench --site {site} list-apps | grep -qw {app} || bench --site {site} install-app {app}")
    in_bench(f"cd sites && ../env/bin/python - {site} {sent}", "prepare_site.py")
    apply(org, site)
    in_bench(f"bench --site {site} clear-cache")
    print(f"Ready: http://{site}:8000 (log in as Administrator, password as in setup.sh)")


if __name__ == "__main__":
    main()
