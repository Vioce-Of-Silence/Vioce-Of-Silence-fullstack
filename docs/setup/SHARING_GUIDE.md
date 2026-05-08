# How to Share Your API

Since the API runs locally during development, here are the best ways to share it with teammates, test on other devices, or deploy publicly.

---

## 1. Local Network (Same Wi-Fi)

Share with devices on the same network:

1. Find your local IP address:
   - **Windows:** `ipconfig` → look for `IPv4 Address` (e.g., `192.168.1.5`)
   - **macOS/Linux:** `ifconfig` or `ip addr`
2. Share the URL: `http://192.168.1.5:3000/api`
3. Swagger docs: `http://192.168.1.5:3000/api-docs`

> **Note:** Ensure your firewall allows incoming connections on port 3000. On Windows, you may need to create an inbound rule in Windows Defender Firewall.

---

## 2. Temporary Public URL (ngrok)

Create a secure tunnel so anyone on the internet can reach your local server:

1. Download and install [ngrok](https://ngrok.com/) (free account required)
2. Run:
   ```bash
   ngrok http 3000
   ```
3. Copy the `Forwarding` URL (e.g., `https://a1b2-c3d4.ngrok-free.app`)
4. Share that URL:
   - **API:** `https://a1b2-c3d4.ngrok-free.app/api`
   - **Docs:** `https://a1b2-c3d4.ngrok-free.app/api-docs`

> The URL changes every time you restart ngrok (free plan). For a fixed subdomain, upgrade to ngrok Pro.

---

## 3. Docker Deployment

Use Docker Compose to run the full stack on any machine:

```bash
git clone https://github.com/Vioce-Of-Silence/Vioce-Of-Silence-fullstack.git
cd Vioce-Of-Silence-fullstack
cp .env.example .env
# Edit .env with your secrets

docker compose up --build -d
```

Services will be available at:
- **Frontend:** http://localhost:8080
- **Backend API:** http://localhost:3000/api
- **Swagger:** http://localhost:3000/api-docs

---

## 4. Cloud Deployment (Production)

For a permanent `https` URL that stays online:

| Platform | Best For | Notes |
|---|---|---|
| [Render](https://render.com) | Backend (Node.js) | Free tier available, auto-deploy from GitHub |
| [Railway](https://railway.app) | Full stack | Free tier, Docker support |
| [Fly.io](https://fly.io) | Backend + DB | Global edge deployment |
| [Vercel](https://vercel.com) | Frontend only | Ideal for the React SPA |
| [MongoDB Atlas](https://mongodb.com/atlas) | Database | Free M0 cluster for small projects |

---

## 5. Export for Postman / Insomnia

Share the API specification without providing a live server:

1. Start the backend: `npm run dev:backend`
2. Open `http://localhost:3000/api-docs-json` in your browser
3. Save the JSON file
4. Import into **Postman** or **Insomnia** — all endpoints, schemas, and examples will be loaded automatically

Alternatively, use the pre-exported spec at [`docs/api/openapi.json`](../api/openapi.json).
