"""Creates a customer's own test site on this machine and sets it up from their answers.

python3 dev/create_site.py "Bright Frame"      (business name or owner email)

The site is named after the business, for example bright-frame.localhost. Running it again
finishes anything that was left and reapplies the answers. It takes a few minutes the first time.
"""

import json
import re
import shlex
import subprocess
import sys
import time
from pathlib import Path

import os

from apply_setup import BENCH_DIR, ROOT, apply, encode, find_account, in_bench, load_state, ready_customer

APPS = {
    "Creative services": ["erpnext", "payments", "frappe_paystack", "crm", "builder", "makarios_core"],
    "Hotels and stays": ["erpnext", "payments", "frappe_paystack", "kamra", "makarios_core", "builder"],
    "Food and drink": ["erpnext", "payments", "frappe_paystack", "ury", "builder", "makarios_core"],
    "Musicians and freelancers": ["erpnext", "payments", "frappe_paystack", "crm", "builder", "frappe_whatsapp", "makarios_core"],
    "Personal brand": ["erpnext", "payments", "frappe_paystack", "crm", "builder", "frappe_whatsapp", "makarios_core"],
}


# Kamra closes Frappe's setup wizard when it is installed, and the company is set up through that wizard
AFTER_COMPANY = {"kamra", "makarios_core"}
# Set on the production server: every site is named <name>.<this>, for example sunrise.example.com
SITE_BASE = os.environ.get("MAKARIOS_SITE_BASE", "")
# names the portal and its own pages use, so a business can never be given them
RESERVED = ("photo", "restaurant", "app", "admin", "api", "www", "mail", "demo")
COMPOSE = ["docker", "compose", "-f", str(ROOT / "dev" / "docker-compose.yml")]


def makarios_core() -> None:
    """Puts our own app into the bench, since the containers cannot see this repository."""
    if BENCH_DIR:
        return  # on the server the app is already linked into the bench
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
    domain = SITE_BASE or "localhost"
    if org.get("site"):
        return f"{org['site']}.{domain}"
    slug = slug_of(org["school"]["name"])
    if not slug:
        sys.exit("The business name needs at least one letter or number to name a site.")
    sharing = [o for o in load_state()["orgs"].values() if (o.get("site") or slug_of(o["school"]["name"])) == slug]
    if slug in RESERVED or len(sharing) > 1:
        sys.exit(f"{slug}.{domain} is not free for this business. Create its site from the admin console.")
    return f"{slug}.{domain}"


def new_site(site: str) -> None:
    """Creates the site's database. The server keeps its passwords in files there, never in this command."""
    if BENCH_DIR:
        in_bench(
            "umask 077; mkdir -p ~/.secrets/sites; "
            f"[ -f ~/.secrets/sites/{site} ] || openssl rand -base64 18 | tr -d '/+=\\n' > ~/.secrets/sites/{site}; "
            f"[ -d sites/{site} ] || bench new-site {site} --mariadb-root-password \"$(cat ~/.secrets/mariadb_root)\" "
            f"--admin-password \"$(cat ~/.secrets/sites/{site})\""
        )
        return
    # throwaway local test passwords, the same as the other test sites (see setup.sh)
    in_bench(f"[ -d sites/{site} ] || bench new-site {site} --mariadb-root-password 123 --admin-password admin --mariadb-user-host-login-scope='%'")


def publish(site: str) -> str:
    """On the server, puts the site on the web and gets its HTTPS certificate. Returns the address to use.

    Without a certificate (for example the certificate service refusing a request) the site stays on plain http."""
    if not BENCH_DIR:
        return f"http://{site}:8000"
    # nginx runs as www-data and the bench is private, so it may read only this site's public files
    in_bench(f"sudo setfacl -m u:www-data:x sites/{site} && mkdir -p sites/{site}/public && sudo setfacl -R -m u:www-data:rX sites/{site}/public && sudo setfacl -R -d -m u:www-data:rX sites/{site}/public")
    in_bench("bench setup nginx --yes >/dev/null && sudo nginx -t && sudo systemctl reload nginx")
    try:
        in_bench(f"sudo certbot certonly --nginx -n -d {site}")
        in_bench(
            f"bench --site {site} set-config ssl_certificate /etc/letsencrypt/live/{site}/fullchain.pem && "
            f"bench --site {site} set-config ssl_certificate_key /etc/letsencrypt/live/{site}/privkey.pem && "
            f"bench --site {site} set-config host_name https://{site} && "
            "bench setup nginx --yes >/dev/null && sudo nginx -t && sudo systemctl reload nginx"
        )
        return f"https://{site}"
    except subprocess.CalledProcessError:
        print(f"No certificate for {site}; it stays on http for now.")
        in_bench(f"bench --site {site} set-config host_name http://{site}")
        return f"http://{site}"


def link_files(site: str) -> None:
    """Keeps the site's uploaded files in Spaces, on servers that have the bucket mounted."""
    if Path("/mnt/spaces").is_mount():
        subprocess.run([str(Path(__file__).parent / "spaces" / "link_site.sh"), site], check=True)


def connect_sso(site: str) -> None:
    """Lets the portal sign the owner into this site, with the key the two share."""
    secret, portal = os.environ.get("MAKARIOS_SSO_SECRET"), os.environ.get("MAKARIOS_PORTAL_URL")
    if not secret:
        return
    in_bench(f"bench --site {site} set-config makarios_sso_secret {shlex.quote(secret)}")
    if portal:
        in_bench(f"bench --site {site} set-config makarios_portal_url {shlex.quote(portal)}")


def connect_ai(site: str) -> None:
    """Points the website builder at the portal's AI gateway, with the key the portal issued for this business."""
    url, key = os.environ.get("MAKARIOS_AI_URL"), os.environ.get("MAKARIOS_AI_KEY")
    if not (url and key):
        return
    entries = json.dumps([{"gateway_url": url, "api_key": key}])
    in_bench(f"bench --site {site} set-config ai_keys {shlex.quote(entries)} --parse")
    # the gateway serves one model, so the builder must default to it rather than to Frappe's own choice
    model = os.environ.get("MAKARIOS_AI_MODEL", "claude-sonnet-5-5")
    in_bench(f"bench --site {site} execute builder.ai.presets.sync_site_provider")
    in_bench(f"bench --site {site} execute frappe.db.set_single_value --args {shlex.quote(json.dumps(['Builder Settings', 'default_ai_model', 'frappe/' + model]))}")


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
        new_site(site)
        address = publish(site)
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
        connect_ai(site)
        connect_sso(site)
        link_files(site)
        in_bench(f"bench --site {site} clear-cache")
    except subprocess.CalledProcessError:
        # the failed command carries passwords, so name the step instead of repeating it
        sys.exit(f"Stopped while {step}. Check the log for the cause.")
    print(f"Ready: {address}")


if __name__ == "__main__":
    main()
