# ShiftLK Spares — Deployment Steps

A step-by-step runbook for putting ShiftLK live on **Namecheap cPanel shared hosting**. Do the steps **in order**. Every step says **who** does it, **where**, **what to do**, and how to know it's **done**.

For background, deeper explanations and troubleshooting, see [`DEPLOYMENT.md`](./DEPLOYMENT.md).

---

## How the live site is laid out

```
https://shiftspares.lk/api/*  →  Backend app  (Express + Prisma)  ~/shiftlk-api
https://shiftspares.lk/*      →  Frontend app (Next.js storefront + /admin)  ~/shiftlk-web
                                   │
              Namecheap MySQL (database)  +  Cloudflare R2 (product images)
```

- One domain, one SSL certificate. No `api.` subdomain.
- **Builds never run on the server.** They run on your computer (first time) and on GitHub Actions (every update after that).

**Who is who in this guide**

| Role | Meaning |
|---|---|
| **Owner** | The business owner who holds the Namecheap, Cloudflare and GitHub accounts |
| **Developer** | The person doing the technical setup |

**Placeholders** — replace everywhere:

| Placeholder | Meaning | Example |
|---|---|---|
| `CPUSER` | cPanel username | `shiftlkab` |
| `SERVER_HOST` | Server hostname (Namecheap welcome email) | `server123.web-hosting.com` |
| `NODEVER` | Node.js major version chosen in cPanel | `20` |

---

## Progress checklist

Tick these off as you go.

- [ ] **Phase 1 — Prepare the code** (Steps 1.1 – 1.2)
- [ ] **Phase 2 — Accounts & access** (Steps 2.1 – 2.5)
- [ ] **Phase 3 — Server preparation** (Steps 3.1 – 3.5)
- [ ] **Phase 4 — Backend app** (Steps 4.1 – 4.6)
- [ ] **Phase 5 — Frontend app** (Steps 5.1 – 5.5)
- [ ] **Phase 6 — First admin user** (Steps 6.1 – 6.3)
- [ ] **Phase 7 — Full verification** (Step 7.1)
- [ ] **Phase 8 — Automatic deploys (CI/CD)** (Steps 8.1 – 8.4)
- [ ] **Phase 9 — After go-live** (Step 9.1)

---

## Phase 1 — Prepare the code

### Step 1.1 — Commit the deployment changes to a branch

**Who:** Developer · **Where:** your computer

The repo already contains everything the hosting needs (standalone Next.js build, Prisma engines for CloudLinux, the `/api` path handling, the GitHub Actions workflow, and the `sync_schema` migration). Commit it on a branch:

```bash
git checkout -b deploy/namecheap
git add .github backend docs frontend
git commit -m "Prepare Namecheap cPanel deployment"
git push -u origin deploy/namecheap
```

Open a Pull Request into `main` but **do not merge it yet.**

> ⚠️ Merging into `main` starts an automatic deploy. Merge only in **Step 8.3**, after the server is ready.

**Done when:** the branch is on GitHub and the PR's `test` check is green.

### Step 1.2 — Confirm the build works locally

**Who:** Developer · **Where:** your computer

```bash
npm run install:all
npm run build:api
npm run build:web
npm run test:api
```

**Done when:** all four commands finish without errors.

---

## Phase 2 — Accounts & access

### Step 2.1 — Hosting plan with Node.js

**Who:** Owner · **Where:** Namecheap account

1. Make sure the hosting plan supports **Setup Node.js App** in cPanel. **Stellar Plus** or **Business** is recommended — two Node apps can hit the basic Stellar plan's limits.
2. In cPanel → **Setup Node.js App** → *Create Application*, check the version dropdown offers **20.x or 22.x** (then cancel — don't create anything yet).

**Done when:** you know Node 20 or 22 is available. Write the major version down as `NODEVER`.

### Step 2.2 — Point the domain to the hosting

**Who:** Owner · **Where:** the `.lk` domain registrar's control panel + cPanel

`.lk` domains can't be registered at Namecheap, so the nameservers are set at the **`.lk` registrar** (where the domain was bought), and must point to the **hosting** nameservers.

1. Find the hosting nameservers in the Namecheap **hosting welcome email** (or cPanel's right-hand *General Information*). They are usually:

   ```
   dns1.namecheaphosting.com
   dns2.namecheaphosting.com
   ```

   > ⚠️ **Not** `dns1.registrar-servers.com` / `dns2.registrar-servers.com`. Those are Namecheap's *registrar* DNS, which only serves domains registered at Namecheap — it refuses to answer for a `.lk` domain, so the site won't load.

2. At the `.lk` registrar, set the domain's nameservers to the two hosting nameservers.
3. Make sure `shiftspares.lk` is the hosting account's **main domain**. If the account was created with a different domain, add `shiftspares.lk` in cPanel → **Domains** → *Create A New Domain* (uncheck "Share document root").

Check from any computer (changes can take a few hours):

```bash
dig NS shiftspares.lk +short     # must list the namecheaphosting.com servers
dig A shiftspares.lk +short      # must show the hosting server's IP
```

**Done when:** both commands return values, and `http://shiftspares.lk` shows the hosting's default page.

### Step 2.3 — Ask Namecheap to enable SSH

**Who:** Owner · **Where:** Namecheap live chat

Ask support: *"Please enable SSH access for my cPanel account."* SSH uses port **`21098`**.

**Done when:** support confirms SSH is enabled.

### Step 2.4 — Create the Cloudflare R2 bucket

**Who:** Owner (or Developer with access) · **Where:** Cloudflare dashboard → **R2**

1. Create a bucket (e.g. `shiftlk-media`).
2. **Public access — leave it off to start.** With `R2_PUBLIC_DOMAIN` empty, images are served through `https://shiftspares.lk/api/v1/media/...` and nothing else is needed.
   > A custom image domain (e.g. `media.shiftspares.lk`) needs the domain's DNS to be on **Cloudflare**, which isn't the case while the nameservers point to Namecheap hosting. The `r2.dev` URL works but Cloudflare rate-limits it and does not recommend it for production. Revisit this if image traffic grows.
3. **R2 → Manage API tokens → Create API token** with *Object Read & Write* on this bucket only.
4. Copy: **Account ID**, **Access Key ID**, **Secret Access Key** and the bucket name.

> If an R2 key was ever committed or shared before, **delete that old token** now.

**Done when:** you have the four R2 values saved in a password manager.

### Step 2.5 — Give the developer access

**Who:** Owner

- **cPanel** login (or create a separate cPanel user if the plan allows).
- **GitHub** repo: add the developer as a collaborator with **Admin** rights (needed to add Actions secrets).
- Decide and share privately: **admin email**, **admin password** (long, unique), **WhatsApp business number** (format `947XXXXXXXX`).

> Share passwords and keys only through a password manager or a private one-to-one message you delete afterwards — never email or group chats.

**Done when:** the developer can log in to cPanel and see repo **Settings** on GitHub.

---

## Phase 3 — Server preparation

### Step 3.1 — Set up an SSH key

**Who:** Developer · **Where:** your computer + cPanel

1. Create a key just for this site:

   ```bash
   ssh-keygen -t ed25519 -C "shiftlk-deploy" -f ~/.ssh/shiftlk_deploy
   ```

2. cPanel → **SSH Access** → *Manage SSH Keys* → **Import Key** → paste the contents of `~/.ssh/shiftlk_deploy.pub` → *Import*.
3. Back in the key list → **Manage** → **Authorize**.
4. Add to `~/.ssh/config` on your computer:

   ```
   Host shiftlk
     HostName SERVER_HOST
     Port 21098
     User CPUSER
     IdentityFile ~/.ssh/shiftlk_deploy
   ```

5. Test:

   ```bash
   ssh shiftlk
   ```

**Done when:** `ssh shiftlk` logs you in without asking for a password.

### Step 3.2 — Check the server's OpenSSL version

**Who:** Developer · **Where:** SSH

```bash
openssl version
```

`backend/prisma/schema.prisma` already supports **1.1.x** and **3.0.x**. If the server shows something else (e.g. `1.0.x`), add `"rhel-openssl-1.0.x"` to `binaryTargets`, commit, and push to the branch.

**Done when:** the server's OpenSSL version is covered by `binaryTargets`.

### Step 3.3 — Create the MySQL database

**Who:** Developer · **Where:** cPanel → **MySQL® Databases**

1. **Create New Database:** `shiftlk` → it becomes `CPUSER_shiftlk`.
2. **Add New User:** `shiftlk` → it becomes `CPUSER_shiftlk`. Generate a long password using **only letters and numbers** (avoids URL-encoding problems). Save it.
3. **Add User To Database** → choose both → tick **ALL PRIVILEGES** → *Make Changes*.

Write down the connection string:

```
mysql://CPUSER_shiftlk:DB_PASSWORD@localhost:3306/CPUSER_shiftlk?charset=utf8mb4
```

**Done when:** the user is listed under the database in *Current Databases* with all privileges.

### Step 3.4 — SSL and HTTPS

**Who:** Developer · **Where:** cPanel

1. **SSL/TLS Status** → *Run AutoSSL* → `shiftspares.lk` and `www.shiftspares.lk` show a green padlock.
2. **Domains** → turn on **Force HTTPS Redirect** for `shiftspares.lk`.

**Done when:** `http://shiftspares.lk` redirects to `https://shiftspares.lk` with a valid certificate.

### Step 3.5 — Redirect `www` to the main domain

**Who:** Developer · **Where:** cPanel → **Domains → Redirects**

Add a **Permanent (301)** redirect: `www.shiftspares.lk` → `https://shiftspares.lk`, wild card redirect **on**.

> Why: the admin login cookie belongs to `shiftspares.lk`. Admins using `www.` would get logged out repeatedly.

**Done when:** `https://www.shiftspares.lk/anything` lands on `https://shiftspares.lk/anything`.

---

## Phase 4 — Backend app (`shiftspares.lk/api`)

> Create the backend **before** the frontend.

### Step 4.1 — Create the backend Node.js app

**Who:** Developer · **Where:** cPanel → **Setup Node.js App** → **Create Application**

| Field | Value |
|---|---|
| Node.js version | `NODEVER` (20.x or 22.x) |
| Application mode | `Production` |
| Application root | `shiftlk-api` |
| Application URL | domain `shiftspares.lk`, path **`api`** |
| Application startup file | `dist/server.js` |

Click **Create**. At the top of the app page cPanel shows a command like:

```bash
source /home/CPUSER/nodevenv/shiftlk-api/NODEVER/bin/activate && cd /home/CPUSER/shiftlk-api
```

**Copy it** — you'll need it in Step 4.4 and Step 8.1.

**Done when:** the app appears in the Node.js app list with URL `shiftspares.lk/api`.

### Step 4.2 — Add the backend environment variables

**Who:** Developer · **Where:** same app page → **Environment variables** → *Add Variable* → **Save**

Generate the two JWT secrets on your computer (run twice, use different values):

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | connection string from Step 3.3 |
| `FRONTEND_ORIGIN` | `https://shiftspares.lk` |
| `ADMIN_ORIGIN` | `https://shiftspares.lk` |
| `JWT_SECRET` | first random value |
| `JWT_REFRESH_SECRET` | second, **different** random value |
| `JWT_ACCESS_EXPIRES_IN` | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | `7d` |
| `LOCKOUT_MAX_ATTEMPTS` | `5` |
| `LOCKOUT_MINUTES` | `10` |
| `MAX_FILE_SIZE_MB` | `5` |
| `R2_ACCOUNT_ID` | from Step 2.4 |
| `R2_ACCESS_KEY_ID` | from Step 2.4 |
| `R2_SECRET_ACCESS_KEY` | from Step 2.4 |
| `R2_BUCKET_NAME` | from Step 2.4 |
| `R2_PUBLIC_DOMAIN` | **leave empty** (images are served through `/api/v1/media/`) — see Step 2.4 |

> **Do not set** `PORT` (cPanel assigns it) or `COOKIE_DOMAIN` (not needed on a single domain).

**Done when:** all variables are saved.

### Step 4.3 — Build and upload the backend

**Who:** Developer · **Where:** your computer (on the `deploy/namecheap` branch)

```bash
cd backend
npm ci
npx prisma generate
npm run build

rsync -avz dist prisma package.json package-lock.json shiftlk:~/shiftlk-api/
```

> **Never upload `node_modules`** for the backend — cPanel keeps dependencies in its own virtual environment.

**Done when:** `ssh shiftlk ls ~/shiftlk-api` shows `dist`, `prisma`, `package.json`, `package-lock.json`.

### Step 4.4 — Install dependencies and create the tables

**Who:** Developer · **Where:** SSH

```bash
ssh shiftlk
source /home/CPUSER/nodevenv/shiftlk-api/NODEVER/bin/activate && cd /home/CPUSER/shiftlk-api
npm ci --omit=dev
npx prisma generate
npx prisma migrate deploy
```

`migrate deploy` creates all tables from `prisma/migrations/`.

> Production always uses `prisma migrate deploy`. **Never** run `prisma db push` or `npm run db:clear` on the live database.

**Done when:** `migrate deploy` ends with *"All migrations have been successfully applied."*

### Step 4.5 — Start the backend

**Who:** Developer · **Where:** cPanel → **Setup Node.js App** → backend app

Click **Restart**.

### Step 4.6 — Check the backend

**Who:** Developer · **Where:** browser

| Open | Expected |
|---|---|
| `https://shiftspares.lk/api/health` | `{"status":"healthy", ...}` |
| `https://shiftspares.lk/api/v1/products` | JSON (an empty list is fine at this point) |

If you get **503 / "Incomplete response"**, read `~/shiftlk-api/stderr.log` over SSH. It's almost always a missing environment variable or a Prisma engine/OpenSSL mismatch — see [`DEPLOYMENT.md` §13](./DEPLOYMENT.md#13-troubleshooting).

**Done when:** both URLs return JSON.

---

## Phase 5 — Frontend app (`shiftspares.lk`)

### Step 5.1 — Create the frontend Node.js app

**Who:** Developer · **Where:** cPanel → **Setup Node.js App** → **Create Application**

| Field | Value |
|---|---|
| Node.js version | same as backend |
| Application mode | `Production` |
| Application root | `shiftlk-web` (**not** `public_html`) |
| Application URL | domain `shiftspares.lk`, path **empty** |
| Application startup file | `server.js` |

> cPanel now manages `public_html/.htaccess` (frontend) and `public_html/api/.htaccess` (backend). Don't edit or delete them, and don't put other files in `public_html/api/`.

**Done when:** both apps are listed — `shiftspares.lk/api` and `shiftspares.lk`.

### Step 5.2 — Add the frontend environment variables

**Who:** Developer · **Where:** frontend app page → **Environment variables**

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `HOSTNAME` | `0.0.0.0` |
| `NEXT_PUBLIC_SITE_URL` | `https://shiftspares.lk` |
| `NEXT_PUBLIC_API_URL` | `https://shiftspares.lk/api/v1` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `947XXXXXXXX` |
| `NEXT_PUBLIC_ADMIN_URL` | `https://shiftspares.lk/admin` |

**Done when:** all variables are saved.

### Step 5.3 — Build the frontend

**Who:** Developer · **Where:** your computer

> `NEXT_PUBLIC_*` values are **baked into the build**, so they must be set here too — not only in cPanel.

```bash
cd frontend
npm ci

NEXT_PUBLIC_SITE_URL=https://shiftspares.lk \
NEXT_PUBLIC_API_URL=https://shiftspares.lk/api/v1 \
NEXT_PUBLIC_WHATSAPP_NUMBER=947XXXXXXXX \
NEXT_PUBLIC_ADMIN_URL=https://shiftspares.lk/admin \
npm run build

cp -r public .next/standalone/
mkdir -p .next/standalone/.next
cp -r .next/static .next/standalone/.next/
ls .next/standalone/server.js
```

**Done when:** the last command prints `.next/standalone/server.js`.

### Step 5.4 — Upload and start the frontend

**Who:** Developer · **Where:** your computer, then cPanel

```bash
rsync -avz --delete \
  --exclude 'tmp/' --exclude 'stderr.log' --exclude '.htaccess' --exclude '.well-known/' \
  .next/standalone/ shiftlk:~/shiftlk-web/
```

Then cPanel → frontend app → **Restart**.

> **Do not** click *Run NPM Install* for the frontend — the standalone build already includes its dependencies.

### Step 5.5 — Check the frontend

**Who:** Developer · **Where:** browser

| Open | Expected |
|---|---|
| `https://shiftspares.lk` | Storefront loads |
| `https://shiftspares.lk/api/health` | Still returns JSON (not the storefront's 404 page) |

**Done when:** both behave as expected.

---

## Phase 6 — First admin user

### Step 6.1 — Allow your computer to reach the database (temporarily)

**Who:** Developer · **Where:** cPanel → **Remote MySQL®**

Add **your current public IP** (search "what is my IP").

### Step 6.2 — Run the seed once

**Who:** Developer · **Where:** your computer

```bash
cd backend
DATABASE_URL="mysql://CPUSER_shiftlk:DB_PASSWORD@SERVER_HOST:3306/CPUSER_shiftlk?charset=utf8mb4" \
INITIAL_ADMIN_EMAIL="owner-admin@example.lk" \
INITIAL_ADMIN_PASSWORD="<the strong password from Step 2.5>" \
INITIAL_ADMIN_NAME="Store Owner" \
npm run prisma:seed
```

This creates the admin user, the order counter, delivery zones, categories, brands **and demo products**.

> ⚠️ **Run the seed only once on production.** Running it again **resets the admin password**.
> Always pass `INITIAL_ADMIN_PASSWORD` — without it the seed uses the public development password.

**Done when:** the output shows `✅ Admin user ready: <your admin email>`.

### Step 6.3 — Lock the database again

**Who:** Developer · **Where:** cPanel → **Remote MySQL®**

**Remove your IP** from the list.

Then log in at `https://shiftspares.lk/admin` and delete any demo products you don't want live.

**Done when:** Remote MySQL has no IPs listed and the demo data is cleaned up.

---

## Phase 7 — Full verification

### Step 7.1 — Run through every check

**Who:** Developer (with Owner for the last two) · **Where:** browser

- [ ] `https://shiftspares.lk/api/health` → `{"status":"healthy"...}`
- [ ] `https://shiftspares.lk/api/v1/products` → JSON, and **no `cost_price` field** anywhere
- [ ] `https://shiftspares.lk` loads; `/si` and `/ta` show Sinhala and Tamil with correct fonts
- [ ] `https://shiftspares.lk/robots.txt` disallows `/admin` and `/api/`
- [ ] `https://shiftspares.lk/admin` redirects to `/admin/login`
- [ ] Log in → `/admin/dashboard` loads, refreshing the page keeps you logged in
- [ ] DevTools → Application → Cookies: `access_token` is `HttpOnly` and `Secure`
- [ ] Upload a product image in the admin → the image shows on the product page
- [ ] Place a test order from the storefront → it appears in `/admin/orders` as **PENDING**
- [ ] Confirm the test order → stock decreases; cancel it → stock is restored

**Done when:** every box is ticked. The site is now live.

---

## Phase 8 — Automatic deploys (CI/CD)

After this phase, every merge into `main` tests the code and deploys both apps automatically. Runtime secrets (database password, JWT secrets, R2 keys) **stay only in cPanel** — GitHub never sees them.

### Step 8.1 — Add GitHub secrets and variables

**Who:** Developer · **Where:** GitHub repo → **Settings → Secrets and variables → Actions**

Get the server's host key on your computer:

```bash
ssh-keyscan -p 21098 SERVER_HOST
```

**Secrets** tab:

| Name | Value |
|---|---|
| `SSH_HOST` | `SERVER_HOST` |
| `SSH_USER` | `CPUSER` |
| `SSH_PORT` | `21098` |
| `SSH_PRIVATE_KEY` | full contents of `~/.ssh/shiftlk_deploy` (the **private** key, no `.pub`) |
| `SSH_KNOWN_HOSTS` | output of the `ssh-keyscan` command |

**Variables** tab:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://shiftspares.lk` |
| `NEXT_PUBLIC_API_URL` | `https://shiftspares.lk/api/v1` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `947XXXXXXXX` |
| `NEXT_PUBLIC_ADMIN_URL` | `https://shiftspares.lk/admin` |
| `NODE_VENV_API` | `/home/CPUSER/nodevenv/shiftlk-api/NODEVER/bin/activate` |

**Done when:** 5 secrets and 5 variables are saved.

### Step 8.2 — Back up the database

**Who:** Developer · **Where:** cPanel → **Backup** → *Download a MySQL Database Backup* → `CPUSER_shiftlk`

Do this before the first automatic deploy (and before any deploy that includes a new migration).

### Step 8.3 — Merge the Pull Request

**Who:** Developer · **Where:** GitHub

Merge the PR from Step 1.1 into `main`. Then open the **Actions** tab and watch **Deploy to Namecheap**:

1. `test` — installs, migrates a throwaway MySQL, type-checks, runs unit tests
2. `deploy-api` — builds, uploads, installs, migrates, restarts, checks `/api/health`
3. `deploy-web` — builds, uploads, restarts, checks the homepage

**Done when:** all three jobs are green and the site still passes the Phase 7 checks.

### Step 8.4 — Protect the `main` branch

**Who:** Owner or Developer (admin) · **Where:** GitHub → **Settings → Branches → Add rule** for `main`

- Require a pull request before merging
- Require status checks to pass → select **`test`**

**Done when:** pushing directly to `main` is blocked.

From now on, the update flow is: **branch → PR → `test` passes → merge → automatic deploy.**

---

## Phase 9 — After go-live

### Step 9.1 — Security and maintenance checklist

**Who:** Owner + Developer

- [ ] Admin password is strong and unique; the default dev password is used nowhere
- [ ] Old R2 tokens deleted; only the new one exists
- [ ] Remote MySQL has no IPs listed
- [ ] Database backup schedule agreed (cPanel Backup / JetBackup), and a backup is taken before every deploy with a migration
- [ ] Owner knows: products, stock, prices and orders are managed at `https://shiftspares.lk/admin` — no developer needed
- [ ] Remaining items in [`SECURITY_REVIEW.md`](./SECURITY_REVIEW.md) planned

---

## Quick reference

| Task | How |
|---|---|
| Deploy an update | Merge a PR into `main` (automatic) |
| Re-run a deploy | GitHub → Actions → *Deploy to Namecheap* → **Run workflow** |
| Restart an app | cPanel → Setup Node.js App → **Restart**, or `ssh shiftlk touch ~/shiftlk-api/tmp/restart.txt` |
| Change a server setting | cPanel → app → Environment variables → Save → **Restart** |
| See errors | `~/shiftlk-api/stderr.log`, `~/shiftlk-web/stderr.log` |
| Roll back | `git revert` the bad commit in a PR and merge it |
| Something broke | [`DEPLOYMENT.md` §13 Troubleshooting](./DEPLOYMENT.md#13-troubleshooting) |
