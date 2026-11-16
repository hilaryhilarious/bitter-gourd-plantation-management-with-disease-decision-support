# GourDian AI — Owner web portal

React web client for owner administration and analytics. Caretaker fieldwork belongs in the React Native Android application.

See **OWNER_WEB_SETUP.md** for installation, API requirements, reporting definitions and verification details. See **BACKEND_SETUP.md** for previously supplied optional reference/combined-monitoring endpoints.

```powershell
npm install
npm run dev
```

Configure the existing Laravel address through `.env` (`VITE_API_BASE_URL=/api/v1` and `API_PROXY_TARGET=http://127.0.0.1:8002` when running Laravel on port8002 on the same computer). Vite proxies `/api` in development. Production hosting needs its own `/api` reverse proxy or a deployed API base URL and suitable Laravel CORS configuration.

```powershell
npm test
npm run build
```

Actual Flaticon Uicons assets are bundled locally with visible footer attribution. Existing JWT authentication, private images, backend permissions and custom resource IDs are preserved. No demo credentials, Firebase or direct browser-to-Python requests.
