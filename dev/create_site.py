"""Creates a customer's own test site on this machine and sets it up from their answers.

python3 dev/create_site.py "Bright Frame"      (business name or owner email)

The site is named after the business, for example bright-frame.localhost. Running it again
finishes anything that was left and reapplies the answers. It takes a few minutes the first time.
"""

import re
import subprocess
import sys
import time
from pathlib import Path

from apply_setup import ROOT, apply, encode, find_account, in_bench, load_state, ready_customer

APPS = {
    "Creative services": ["erpnext", "payments", "frappe_paystack", "crm", "builder"],
    "Hotels and stays": ["erpnext", "payments", "frappe_paystack", "kamra", "makarios_core", "builder"],
    "Food and drink": ["erpnext", "payments", "frappe_paystack", "ury", "builder"],
    "Musicians and freelancers": ["erpnext", "payments", "frappe_paystack", "crm", "builder", "frappe_whatsapp", "makarios_core"],
    "Personal brand": ["erpnext", "payments", "frappe_paystack", "crm", "builder", "frappe_whatsapp", "makarios_core"],
}


# Kamra closes Frappe's setup wizard when it is installed, and the company is set up through that wizard
AFTER_COMPANY = {"kamra", "makarios_core"}
COMPOSE = ["docker", "compose", "-f", str(ROOT / "dev" / "docker-compose.yml")]


def makarios_core() -> None:
    """Puts our own app into the bench, since the containers cannot see this repository."""
    subprocess.run([*COMPOSE, "cp", str(ROOT / "apps" / "makarios_core"), "bench:/workspace/frappe-bench/apps/"], check=True)
    try:
        in_bench("grep -qx makarios_core sites/apps.txt")
    except subprocess.CalledProcessError:
        # the list may end without a newline, and appending to that glues the names together
        in_bench("./env/bin/pip install -q -e apps/makarios_core && printf '\\nmakarios_core\\n' >> sites/apps.txt && sed -i '/^$/d' sites/apps.txt")
        # the running web, worker and scheduler processes only learn of a new app when they start
        subprocess.run([*COMPOSE, "restart", "bench"], check=True)
        for _ in range(60):
            if subprocess.run(["curl", "-s", "-o", "/dev/null", "http://localhost:8000"], check=False).returncode == 0:
                break
            time.sleep(2)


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
        if "makarios_core" in APPS[template]:
            makarios_core()
        # throwaway local test passwords, the same as the other test sites (see setup.sh)
        in_bench(f"[ -d sites/{site} ] || bench new-site {site} --mariadb-root-password 123 --admin-password admin --mariadb-user-host-login-scope='%'")
        def install(apps):
            for app in apps:
                in_bench(f"bench --site {site} list-apps | grep -qw {app} || bench --site {site} install-app {app}")

        step = "installing the apps"
        install([app for app in APPS[template] if app not in AFTER_COMPANY])
        step = "setting up the business"
        in_bench(f"cd sites && ../env/bin/python - {site} {sent}", "prepare_site.py")
        step = "installing the apps"
        install([app for app in APPS[template] if app in AFTER_COMPANY])
        apply(org, site)
        in_bench(f"bench --site {site} clear-cache")
    except subprocess.CalledProcessError:
        # the failed command carries passwords, so name the step instead of repeating it
        sys.exit(f"Stopped while {step}. Check that Docker is running, then see the log.")
    print(f"Ready: http://{site}:8000 (log in as Administrator, password as in setup.sh)")


if __name__ == "__main__":
    main()
