"""Stands in for dev/create_site.py in the smoke test: fails once a staff note asks it to."""

import json
import os
import sqlite3
import sys
import time

state = json.loads(sqlite3.connect(os.environ["DB_PATH"]).execute("select data from app_state").fetchone()[0])
org = state["orgs"][state["users"][sys.argv[1]]["orgId"]]
time.sleep(0.5)
if org.get("notes"):
    sys.exit("Stopped while installing the apps.")
print(f"Invite: http://{org['site']}.localhost:8000/update-password?key=abc")
print(f"Ready: http://{org['site']}.localhost:8000 (log in)")
