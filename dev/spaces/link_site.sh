#!/usr/bin/env bash
# Moves one site's uploaded files into Spaces and leaves links behind, so Frappe and nginx use them as before.
# Safe to run again. Usage: link_site.sh <site>
set -euo pipefail
site=$1
bench=${MAKARIOS_BENCH:-/home/makarios/frappe-bench}
# without the mount, files would be moved onto the local disk and then hidden once it returned
mountpoint -q /mnt/spaces || { echo "/mnt/spaces is not mounted" >&2; exit 1; }
[ -d "$bench/sites/$site" ] || { echo "no such site: $site" >&2; exit 1; }
for kind in public private; do
  local_dir="$bench/sites/$site/$kind/files" remote_dir="/mnt/spaces/$site/$kind-files"
  mkdir -p "$remote_dir"
  # object storage has no empty folders, so this keeps the folder there after a remount
  touch "$remote_dir/.keep"
  [ -L "$local_dir" ] && continue
  mkdir -p "$local_dir"
  cp -r "$local_dir/." "$remote_dir/"
  diff -rq -x .keep "$local_dir" "$remote_dir" >/dev/null || { echo "copy of $kind files does not match" >&2; exit 1; }
  rm -rf "$local_dir"
  ln -s "$remote_dir" "$local_dir"
done
# nginx hands out private files only on Frappe's say-so, and has to reach them to do it
sudo setfacl -m u:www-data:x "$bench/sites/$site" "$bench/sites/$site/private" "$bench/sites/$site/public"
echo "linked $site"
