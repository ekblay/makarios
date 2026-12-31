#!/usr/bin/env bash
# Mounts the DigitalOcean Spaces bucket at /mnt/spaces on the server, where sites keep their uploaded files.
# Run once as the makarios user. Needs ~/.secrets/rclone.conf (a key limited to the bucket) and ~/.secrets/spaces_bucket.
set -euo pipefail
sudo apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq rclone fuse3 >/dev/null
sudo sed -i 's/^#user_allow_other/user_allow_other/' /etc/fuse.conf
sudo install -d -o makarios -g makarios -m 700 /mnt/spaces
bucket=$(cat ~/.secrets/spaces_bucket)
sudo tee /etc/systemd/system/makarios-spaces.service >/dev/null <<UNIT
[Unit]
Description=Spaces bucket for site files
After=network-online.target
Wants=network-online.target
Before=supervisor.service makarios-portal.service

[Service]
Type=notify
User=makarios
# files are readable by the owner and by nginx (group www-data), by nobody else
ExecStart=/usr/bin/rclone mount spaces:$bucket /mnt/spaces --config /home/makarios/.secrets/rclone.conf \\
  --allow-other --default-permissions --gid $(id -g www-data) --umask 027 --vfs-cache-mode full --vfs-cache-max-size 8G \\
  --cache-dir /home/makarios/.cache/rclone --vfs-write-back 5s --dir-cache-time 10m
ExecStop=/bin/fusermount3 -u /mnt/spaces
Restart=always
RestartSec=5
# rclone sets the group of mounted files to www-data, which needs the service to hold that group
SupplementaryGroups=www-data

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable -q makarios-spaces
sudo systemctl restart makarios-spaces
mountpoint /mnt/spaces
