# SaveReel.pro

**SaveReel** is a modern, high-performance web application designed for downloading public videos and audio from major platforms (YouTube including Shorts, Instagram Reels, TikTok, Pinterest, Facebook, and X/Twitter).

Built as a **100% unified Next.js 14 Full-Stack Application** with native TypeScript API route handlers, SQLite database engine, `yt-dlp`, and `ffmpeg`.

---

## Features

- **Multi-Platform Support**: YouTube, Shorts, TikTok, Instagram Reels, Pinterest, Facebook, and X (Twitter).
- **100% Node.js Full-Stack Architecture**: Single server, single port — runs completely with `npm install` and `npm start`.
- **Merged High Quality MP4 & MP3**: Automatically merges 1080p/720p best video and audio via `ffmpeg`, or extracts standalone 192kbps MP3 audio.
- **Embedded SQLite Database**: Auto-seeds admin credentials (`admin` / `AdminPass123!`), SEO settings, tracking, ad slots, and overlays.
- **Mobile-First Minimalist UI**: Dark/Light mode toggle, dynamic platform badge auto-highlighting, skeleton loaders, and live download indicators.
- **Full Admin Panel (`/admin`)**: Dashboard analytics, SEO management, ad units, and modals.

---

## Tech Stack

- **Full-Stack Framework**: Next.js 14 (App Router & Route Handlers), TypeScript, Tailwind CSS, Lucide Icons
- **Database**: SQLite3 with asynchronous Node.js driver (`sqlite` + `sqlite3`)
- **Media Engine**: `yt-dlp` & `ffmpeg`
- **Authentication**: JWT session cookies + bcryptjs security

---

## 🚀 Quick Start (Single Command)

```bash
cd frontend
npm install
npm run build
npm start
```
Your full-stack application and API are now live on `http://localhost:3000`!

---

## cPanel / MilesWeb Cloud Deployment

1. Open **cPanel** > **Setup Node.js App**.
2. Create application selecting Node 18 or 20, pointing to the `frontend` folder.
3. In cPanel Terminal:
   ```bash
   cd ~/savereel/frontend
   npm install
   npm run build
   ```
4. Click **Restart Application** in cPanel!


# Windows
.\venv\Scripts\activate
# Linux/macOS
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Backend runs at `http://localhost:8000`. Swagger API documentation is available at `http://localhost:8000/docs`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:3000` (or `http://localhost:3005`).

---

## Docker & Docker Compose Deployment

To deploy both frontend and backend in isolated containers:

```bash
# Build and start services
docker-compose up -d --build

# View logs
docker-compose logs -f
```

---

## VPS + Nginx + HTTPS (Let's Encrypt) Deployment

### 1. Nginx Configuration
Create an Nginx server block at `/etc/nginx/sites-available/savereel`:

```nginx
server {
    server_name yourdomain.com www.yourdomain.com;

    # Maximum upload/download buffer size
    client_max_body_size 600M;

    # Frontend Next.js app
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Backend FastAPI API
    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Disable buffering for smooth large file downloads
        proxy_buffering off;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }
}
```

Enable the site and obtain a free SSL certificate:
```bash
sudo ln -s /etc/nginx/sites-available/savereel /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Install Certbot and SSL certificate
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## Daily yt-dlp Auto-Update Setup

Video streaming platforms regularly update their player signatures and anti-bot checks. Keep `yt-dlp` updated daily using the included script:

```bash
# Add a daily cron job running at 03:00 AM
crontab -e

# Add line:
0 3 * * * /path/to/savereel/backend/venv/bin/python /path/to/savereel/update_ytdlp.py >> /var/log/ytdlp-updater.log 2>&1
```

---

## Troubleshooting & Anti-Bot Mitigations

### 1. "Sign in to confirm you're not a bot" or YouTube Block
When YouTube or other platforms detect datacenter IP ranges, they may challenge the request with bot verification.

**Solution: Netscape Cookies File**
1. Install an extension such as **Get cookies.txt LOCALLY** on Chrome or Firefox.
2. Sign into your YouTube or target platform account in that browser.
3. Export your cookies into a `cookies.txt` file.
4. Place the file securely on the server (e.g. `/app/cookies.txt`) and set permissions (`chmod 600`).
5. Update `.env`:
   ```env
   COOKIES_FILE=/path/to/cookies.txt
   ```
6. SaveReel will automatically load this cookies file into `yt-dlp` calls.

### 2. Datacenter IP Blocks & Geoblocking
**Solution: Residential or Rotating Proxies**
Many social networks block commercial VPS IPs (AWS, DigitalOcean, Hetzner, GCP).
Configure a residential or dedicated rotating proxy in `.env`:
```env
PROXY_URL=http://username:password@residential-proxy.example.com:8080
# Or SOCKS5:
# PROXY_URL=socks5://127.0.0.1:9050
```

---

## License & Compliance Disclaimer

Only download content you own or have permission to download. SaveReel does not host any media files. All processing occurs on-demand and temporary files are purged automatically.
