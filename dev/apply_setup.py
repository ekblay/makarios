"""Sets up a test site from one customer's saved setup answers. Safe to run again.

python3 dev/apply_setup.py "Bright Frame"      (business name or owner email)

Reads the portal's development database and changes only the local test sites.
"""

import base64
import json
import os
import sqlite3
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Set on the production server, where the bench is a folder on the machine itself rather than a container.
BENCH_DIR = os.environ.get("MAKARIOS_BENCH")


def load_state() -> dict:
    path = os.environ.get("DB_PATH") or ROOT / "portal" / "makarios.db"
    db = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    return json.loads(db.execute("select data from app_state where id = 1").fetchone()[0])


def find_account(wanted: str) -> tuple[str, dict]:
    """The owner email and record of the one business with this name or owner email."""
    state = load_state()
    emails = {u.get("orgId"): email for email, u in state["users"].items()}
    found = [
        (emails.get(org_id, ""), org) for org_id, org in state["orgs"].items()
        if wanted.lower() in (org["school"]["name"].lower(), emails.get(org_id, "").lower())
    ]
    if len(found) != 1:
        sys.exit(f"Expected one business called {wanted!r}, found {len(found)}.")
    return found[0]


def ready_customer(wanted: str) -> dict:
    """The business with this name or owner email, if it has a test template and finished setup."""
    org = find_account(wanted)[1]
    if org["school"]["type"] not in ("Creative services", "Food and drink", "Personal brand", "Musicians and freelancers", "Hotels and stays"):
        sys.exit(f"There is no test setup for the {org['school']['type']} template.")
    if not (org.get("setup") or {}).get("completedAt"):
        sys.exit("This business has not finished the setup questions.")
    return org


def encode(data: dict) -> str:
    return base64.b64encode(json.dumps(data).encode()).decode()


def in_bench(command: str, script: str = "") -> None:
    """Runs a command in the bench folder, feeding it one of the scripts here.

    In the test containers on a laptop, or directly in the bench folder on the server."""
    if BENCH_DIR:
        subprocess.run(
            ["bash", "-lc", f"export PATH=$HOME/.local/bin:$PATH; cd {BENCH_DIR} && {command}"],
            input=(ROOT / "dev" / script).read_bytes() if script else b"",
            check=True,
        )
        return
    subprocess.run(
        ["docker", "compose", "-f", str(ROOT / "dev" / "docker-compose.yml"), "exec", "-T", "bench", "bash", "-lc",
         f"cd /workspace/frappe-bench && {command}"],
        input=(ROOT / "dev" / script).read_bytes() if script else b"",
        check=True,
    )


def apply(org: dict, site: str = "") -> None:
    """Applies the answers to a site, or to the shared test site for the template."""
    payload = encode({"business": org["school"]["name"], "answers": {**org["setup"]["answers"], "city": org["school"].get("city", "")}})
    in_bench(f"cd sites && ../env/bin/python - '{org['school']['type']}' {payload} {site}", "apply_in_site.py")


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    apply(ready_customer(sys.argv[1]))


if __name__ == "__main__":
    main()
