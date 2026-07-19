# Evently — Event Management App

A React + TypeScript frontend backed by a Node/Express + MongoDB API.

```
event-management-main/
├── src/            # React frontend (Vite)
├── server/         # Express + MongoDB backend (the API)
└── public/
```

Data (users, events, bookings) is now stored in **MongoDB** instead of the browser's
localStorage, so it's real, shared, and persists across devices/browsers.

---

## 1. Set up MongoDB

Easiest option — a free MongoDB Atlas cluster:

1. Go to https://www.mongodb.com/cloud/atlas and create a free account / free (M0) cluster.
2. Under **Database Access**, create a database user with a username + password.
3. Under **Network Access**, add your IP (or `0.0.0.0/0` to allow access from anywhere, fine for a demo/school project).
4. Click **Connect → Drivers**, copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

> ⚠️ **Common gotcha:** Atlas's copy-paste connection string usually has *no database name* in it
> (nothing between `.net/` and `?`). Because of that, this project's backend always forces the
> connection to use a database named **`evently`**, no matter what's in your connection string
> (see `server/src/db.js`). When you open Atlas / Compass to check your data, look for a database
> literally named `evently` — not `test`, not blank. The server also prints this on startup:
> ```
> [mongodb] connected — host: cluster0-xxxxx.mongodb.net, database: "evently"
> ```
> If you ever need a different database name, set `MONGODB_DB_NAME` in `server/.env`.

## 2. Run the backend

```bash
cd server
cp .env.example .env
# edit .env and paste your MONGODB_URI, plus set a JWT_SECRET (any long random string)
npm install
npm run dev
```

The first time it starts, it automatically creates:
- a default admin account (`admin@events.com` / `admin123`, configurable in `.env`)
- 4 sample events

You should see:
```
[mongodb] connected
[seed] created default admin account (admin@events.com)
[seed] inserted 4 sample events
[server] listening on http://localhost:5000
```

## 3. Run the frontend

In a separate terminal, from the project root:

```bash
cp .env.example .env   # only needed if your backend isn't at http://localhost:5000
npm install
npm run dev
```

Open the printed local URL. Log in with `admin@events.com` / `admin123` to reach `/admin`.

## 4. Deploying

- **Backend**: deploy `server/` to any Node host (Render, Railway, Fly.io, etc). Set the same
  environment variables from `server/.env.example` in that host's dashboard. Set `CORS_ORIGIN`
  to your deployed frontend's URL.
- **Frontend**: deploy the Vite app as usual (Arcada, Vercel, Netlify, etc), setting `VITE_API_URL`
  to your deployed backend's URL, e.g. `https://your-api.onrender.com/api`.

## API overview

| Method | Route                    | Auth        | Description               |
|--------|--------------------------|-------------|----------------------------|
| POST   | /api/auth/register       | —           | Create a user account      |
| POST   | /api/auth/login          | —           | Log in, returns a JWT      |
| GET    | /api/events              | —           | List all events            |
| POST   | /api/events              | admin       | Create an event            |
| PUT    | /api/events/:id          | admin       | Update an event            |
| DELETE | /api/events/:id          | admin       | Delete an event            |
| GET    | /api/bookings/my         | logged in   | Your own bookings          |
| GET    | /api/bookings             | admin       | All bookings                |
| POST   | /api/bookings             | logged in   | Book an event               |
| DELETE | /api/bookings/:id         | owner/admin | Cancel a booking            |
| PUT    | /api/bookings/:id/status  | admin       | Approve/reject a booking    |
| GET    | /api/users                | admin       | List all users              |
| DELETE | /api/users/:id            | admin       | Delete a user               |

Auth uses a JWT sent as `Authorization: Bearer <token>`. Passwords are hashed with bcrypt —
nothing is ever stored or returned in plain text.

---

## Frontend tooling notes

Built with Vite + React + TypeScript + Tailwind. Standard scripts:

```bash
npm run dev       # start dev server
npm run build     # production build
npm run lint      # eslint
```
