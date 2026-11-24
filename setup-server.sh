#!/bin/bash
# ==============================================================================
# SaveReel.pro Hostinger VPS Automated Server Setup (Ubuntu 22.04 / 24.04 LTS)
# ==============================================================================

set -e

echo "=== 1. Updating System Packages ==="
apt-get update && apt-get upgrade -y

echo "=== 2. Installing Core Tools, FFmpeg, Python & Nginx ==="
apt-get install -y \
    curl \
    git \
    unzip \
    build-essential \
    ffmpeg \
    python3 \
    python3-pip \
    python3-venv \
    nginx \
    certbot \
    python3-certbot-nginx

# Verify FFmpeg
echo "Verifying FFmpeg..."
ffmpeg -version | head -n 1

echo "=== 3. Installing Node.js 20 LTS & PM2 ==="
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
npm install -g pm2

node -v
npm -v
pm2 -v

echo "=== 4. Configuring Firewall (UFW) ==="
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "=== Setup Complete! ==="
echo "Now copy your project files to /var/www/savereel and proceed with backend/frontend setup."
