"""Creates a customer's own test site on this machine and sets it up from their answers.

python3 dev/create_site.py "Bright Frame"      (business name or owner email)

The site is named after the business, for example bright-frame.localhost. Running it again
finishes anything that was left and reapplies the answers. It takes a few minutes the first time.
"""

import re
import subprocess
import sys

from apply_setup import apply, encode, find_account, in_bench, load_state, ready_customer

APPS = {
    "Photography": ["erpnext", "payments", "frappe_paystack", "crm", "builder"],
    "Restaurant": ["erpnext", "payments", "frappe_paystack", "ury", "builder"],
    "Personal brand": ["erpnext", "payments", "frappe_paystack", "crm", "builder"],
}


def slug_of(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def site_for(org: dict) -> str:
    """The site name the portal reserved for this business, or one made from its name."""
    if org.get("site"):
        return f"{org['site']}.localhost"
    slug = slug_of(org["school"]["name"])
    if not slug:
        sys.exit("The business name needs at least one letter or number to name a site.")
    sharing = [o for o in load_state()["orgs"].values() if (o.get("site") or slug_of(o["school"]["name"])) == slug]
    if slug in ("photo", "restaurant") or len(sharing) > 1:
        sys.exit(f"{slug}.localhost is not free for this business. Create its site from the admin console.")
    return f"{slug}.localhost"


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    org = ready_customer(sys.argv[1])
    business, template = org["school"]["name"], org["school"]["type"]
    site = site_for(org)
    sent = encode({"business": business, "email": find_account(sys.argv[1])[0], "owner": org["team"][0]["name"], "template": template})

    print(f"Creating {site}")
    step = "creating the site"
    try:
        # throwaway local test passwords, the same as the other test sites (see setup.sh)
        in_bench(f"[ -d sites/{site} ] || bench new-site {site} --mariadb-root-password 123 --admin-password admin --mariadb-user-host-login-scope='%'")
        step = "installing the apps"
        for app in APPS[template]:
            in_bench(f"bench --site {site} list-apps | grep -qw {app} || bench --site {site} install-app {app}")
        step = "setting up the business"
        in_bench(f"cd sites && ../env/bin/python - {site} {sent}", "prepare_site.py")
        apply(org, site)
        in_bench(f"bench --site {site} clear-cache")
    except subprocess.CalledProcessError:
        # the failed command carries passwords, so name the step instead of repeating it
        sys.exit(f"Stopped while {step}. Check that Docker is running, then see the log.")
    print(f"Ready: http://{site}:8000 (log in as Administrator, password as in setup.sh)")


if __name__ == "__main__":
    main()
