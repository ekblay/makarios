"""Sets up the photography or restaurant test site from one customer's saved setup answers. Safe to run again.

python3 dev/apply_setup.py "Bright Frame"      (business name or owner email)

Reads the portal's development database and changes only the local test sites.
"""

import base64
import json
import sqlite3
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def find_customer(wanted: str) -> dict:
    db = sqlite3.connect(f"file:{ROOT / 'portal' / 'makarios.db'}?mode=ro", uri=True)
    state = json.loads(db.execute("select data from app_state where id = 1").fetchone()[0])
    emails = {u.get("orgId"): email for email, u in state["users"].items()}
    found = [
        org for org_id, org in state["orgs"].items()
        if wanted.lower() in (org["school"]["name"].lower(), emails.get(org_id, "").lower())
    ]
    if len(found) != 1:
        sys.exit(f"Expected one business called {wanted!r}, found {len(found)}.")
    return found[0]


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    org = find_customer(sys.argv[1])
    template = org["school"]["type"]
    if template not in ("Photography", "Restaurant"):
        sys.exit(f"There is no test site for the {template} template.")
    setup = org.get("setup") or {}
    if not setup.get("completedAt"):
        sys.exit("This business has not finished the setup questions.")

    payload = base64.b64encode(json.dumps({"business": org["school"]["name"], "answers": setup["answers"]}).encode()).decode()
    command = f"cd /workspace/frappe-bench/sites && ../env/bin/python - {template} {payload}"
    subprocess.run(
        ["docker", "compose", "-f", str(ROOT / "dev" / "docker-compose.yml"), "exec", "-T", "bench", "bash", "-lc", command],
        input=(ROOT / "dev" / "apply_in_site.py").read_bytes(),
        check=True,
    )


if __name__ == "__main__":
    main()
