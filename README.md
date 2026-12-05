# SaveNear - near-expiry product marketplace (MERN, JavaScript only)

Shopkeepers list products that are close to expiry at a discount. Customers find them nearby
(GPS or manual city/area/PIN), add to cart and reserve for **pickup, pay at the shop**.

## 1. Requirements
- Node.js 20.19+ or 22.12+ (required by the patched frontend tooling)
- MongoDB: local install **or** a free MongoDB Atlas cluster.
  Atlas (and any replica set) enables multi-document transactions; on a standalone local MongoDB the app
  automatically falls back to atomic conditional stock updates, which still prevent overselling.

## 2. Run it locally
```bash
# terminal 1 - API
cd backend
npm install
cp .env.example .env          # then edit MONGO_URI and JWT_SECRET
npm run seed                  # optional demo data (DEV ONLY - wipes the database)
npm run dev                   # http://localhost:5000

# terminal 2 - web app
cd frontend
npm install
npm run dev                   # http://localhost:5173
```
The Vite development proxy targets `http://localhost:5000` by default. To use another API during local development, set `VITE_DEV_API_PROXY_TARGET` in `frontend/.env`.
Demo logins after seeding (password `Password123`):
`customer@savenear.test`, `shop1@savenear.test`, `shop2@savenear.test`, `shop3@savenear.test`.
The seed places shops around Nellore (14.4426, 79.9865) - edit `backend/utils/seed.js` for your city.

**Test on your phone:** run both servers, find your computer's LAN IP and open `http://<ip>:5173`.
Browsers only allow GPS on `https://` or `localhost`; over plain LAN http the app falls back to the
manual city/PIN search, which is fully supported.

## 3. Admin setup and shop approval
Shopkeeper registration creates a **pending** shop. Its products stay hidden from marketplace search and
cannot be added to carts or ordered until an admin approves it. The demo shops created by `npm run seed`
are approved so the development sample data remains visible.

For an existing database, run this once from `backend` to mark legacy shops pending. It only updates shops
that do not yet have a review status, so rerunning it will not reset shops already reviewed:
```powershell
npm run shops:migrate-pending
```

Create the private admin account with a unique password of at least 12 characters containing uppercase
and lowercase letters and a number. You can define `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, and
`ADMIN_PASSWORD` in `backend/.env`; the scripts load that file regardless of the terminal's current
folder. Or set them temporarily in PowerShell instead:
```powershell
$env:ADMIN_NAME = "SaveNear Admin"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PHONE = "9876543210"
$env:ADMIN_PASSWORD = "Use-A-Unique-Strong-Password"
npm run admin:create
Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PHONE, Env:ADMIN_PASSWORD
```
Set up backend email delivery before signing in. Then open
`http://localhost:5173/admin/login`; sign-in requires the admin password and a six-digit code sent to the
admin email. Admin accounts cannot be created through public registration or normal customer/shopkeeper
login. Codes expire in 10 minutes, allow five attempts, and admin sessions expire after eight hours.
Review and approve/reject applications at `/admin/shops`. The development-only `npm run seed`
command wipes the database, including admin accounts; recreate the admin after seeding.

## 4. Environment variables (backend/.env)
| Variable | Required | Purpose |
|---|---|---|
| MONGO_URI | yes | MongoDB connection string |
| JWT_SECRET | yes | 32+ random characters (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| JWT_EXPIRES_IN | no | default `7d` |
| CLIENT_URL | prod | Comma-separated frontend origins allowed by CORS |
| FRONTEND_URL | Optional (email) | Public frontend origin used in email links (falls back to first `CLIENT_URL`, then localhost) |
| BREVO_API_KEY | Optional (email) | Brevo transactional email API key; preferred on Render Free |
| EMAIL_FROM | Optional (email) | Verified sender, e.g. `SaveNear <verified@example.com>`; required with `BREVO_API_KEY` |
| SMTP_EMAIL | Optional (SMTP fallback) | SMTP account email |
| SMTP_PASSWORD | Optional (SMTP fallback) | SMTP/app password; `SMTP_PASS` and `SMTP` are also accepted |
| SMTP_HOST | Optional (SMTP fallback) | SMTP server, default `smtp.gmail.com` |
| SMTP_PORT | Optional (SMTP fallback) | SMTP port, default `587` |
| SMTP_SECURE | Optional (SMTP fallback) | Set `true` for implicit TLS (normally port `465`; port `587` defaults to STARTTLS) |
| APP_UTC_OFFSET | no | Timezone used to make an expiry date "end of that day" (default `+05:30`) |
| PUBLIC_URL | no | Public API URL, used for locally stored upload links |
| CLOUDINARY_* | no | Image hosting. If empty, uploads use local disk in development and are disabled in production |

Frontend (`frontend/.env`): `VITE_API_URL` - `/api` by default; set to the full API URL if hosted separately.

## 5. What is implemented
- **Auth**: JWT, bcrypt (12 rounds), role-based routes (customer / shopkeeper / admin), one account per normalized email per role (the same email may have a customer and shopkeeper account), generic invalid-credentials errors for a wrong role/password combination, profile + password change, and email password resets with six-digit HMAC-protected, single-use OTPs that expire after 10 minutes. Password reset is scoped by email and selected account role. OTP requests are throttled per IP and account; codes lock after five incorrect attempts. Resetting the password invalidates existing sessions. Admin accounts are created only with the private CLI command and require a separate email OTP for sign-in.
- **Shopkeeper**: registration creates a pending shop; products remain private until approval. Dashboard (stock, expiry, order/revenue and completed-order impact metrics), add / edit / delete products with image upload, live discount %, quantity update, filters, shop profile with manually configured weekly hours, incoming orders with accept / reject / ready / complete / cancel.
- **Admin**: shop management page filters pending, approved, rejected, or all shops; admins can approve or reject a shop at any time. Public shop/product discovery, favorites, cart, and checkout require an active approved shop.
- **Customer**: registration, nearby deal search and filters (20 km default, configurable from 1 to 100 km in the account), a separate hometown product rail based on the customer's saved city, interactive shop map, shop hours and ratings, product details, cart and checkout (pickup, pay at shop; customers cannot purchase from their own shop, including through a same-email account), order history, completed-order reviews (a shop owner cannot review their own shop, including legacy duplicate-email accounts), saved shops with in-app deal/restock alerts and configurable emails for newly listed products, and verified order/item/savings impact metrics. Product lists are radius-limited; entering an area, city, or PIN in the location filter explicitly searches that place.
- **Geo**: GeoJSON Points, `2dsphere` indexes, `$geoNear` distance sorting, browser geolocation, manual city/area/PIN lookup (OpenStreetMap Nominatim via the API).
- **Business rules**: expired and zero-quantity products never reach customers; status derives from expiry in real time (plus a background sweeper); stock is decremented atomically at order placement and restored on reject / cancel; accepted orders expire 24 hours after acceptance if not picked up; reviews require a completed order; orders keep price snapshots. Existing accepted orders are backfilled from their acceptance history at API startup. Expiry, in-app alert, and email outbox workers run on the API process. Email jobs are deduplicated in the outbox, retry transient failures, and report delivery failures in server logs.
- **Security**: helmet + CSP, CORS allow-list, rate limiting, request sanitising against NoSQL injection, input validation on every write route, ownership checks (a shop can only change its own products, orders only visible to their customer / shop), upload type + size limits, no stack traces in production.

## 6. API summary
`/api/auth` register, login, forgot-password, reset-password, me (GET/PUT), password - `/api/admin/auth` request-otp, verify-otp - `/api/admin/shops?status=pending|approved|rejected|all` (admin only), `/api/admin/shops/:id/approval` - `/api/shops` list, `:id`, `me`, `me/stats` - `/api/products` list, nearby, search, categories, my-products, CRUD - `/api/cart` items - `/api/orders` create, my-orders, my-impact, shop-orders, `:id`, `:id/status`, `:id/cancel` - `/api/reviews` shop reviews and completed-order review create/read - `/api/favorites` saved shops - `/api/notifications` deal alerts and read state - `/api/geo` geocode, reverse - `/api/health`.
List endpoints return `{ success, <items>, pagination: { page, limit, total, pages } }`.
Product list query params: `q, shop, location, category, minPrice, maxPrice, minDiscount, expiresWithin, lat, lng, radius, sort (distance|expiry|discount|newest|price_asc|price_desc), page, limit`. Nearby searches default to the customer's saved radius (20 km by default); an explicit `location` search filters by the selected place instead.

## 7. Deploy (single service - simplest)
1. Create a MongoDB Atlas cluster, add a DB user, allow network access, copy the connection string.
2. Create a Cloudinary account (free) and copy cloud name / key / secret (needed on hosts with ephemeral disks).
3. Create a **Web Service** on Render / Railway / similar from this repo:
   - Build command: `npm run build`
   - Start command: `npm start`
   - Env: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=https://<your-service-url>`, `FRONTEND_URL=https://<your-service-url>`, `BREVO_API_KEY`, `EMAIL_FROM`, `CLOUDINARY_*`
4. In production the API also serves the built React app, so one URL does everything. Health check path: `/api/health`.

For Render Free, use Brevo's HTTPS transactional email API rather than SMTP: create a Brevo API key with **Transactional email** permission, verify a sender address, and set `BREVO_API_KEY` and `EMAIL_FROM` on the backend service. Use a sender such as `SaveNear <verified@example.com>`. The code uses Brevo's transactional send endpoint for OTPs, not the campaign API. See [Brevo's transactional email API](https://developers.brevo.com/docs/send-a-transactional-email).

SMTP remains available as a fallback for local development and hosts that allow outbound SMTP. For Gmail, use a Google App Password (not your regular Gmail password) and enable 2-Step Verification before creating it. When `BREVO_API_KEY` is set, the Brevo API is used; otherwise the backend uses SMTP if configured. Render Free blocks outbound SMTP ports `25`, `465`, and `587`, so SMTP is not suitable for production there. Keep all API and SMTP credentials only in backend environment settings, never in frontend variables or source control. The email queue retries delivery and can be inspected in the `emailoutboxes` collection if a job reaches `failed`.

**Split deploy:** host `frontend` on Vercel/Netlify (build `npm run build`, output `dist`, add an SPA rewrite to `/index.html`), set `VITE_API_URL=https://<api-host>/api`, and put the frontend URL in the API's `CLIENT_URL`.

Serve over HTTPS - phones only allow GPS on secure origins.

Shop maps use OpenStreetMap tiles with visible attribution. For production traffic, follow the tile provider's usage policy and configure a commercial or self-hosted tile provider if required.

## 8. Manual test checklist
1. Register a shopkeeper (use "current location" or search an address) -> dashboard loads.
2. Add a product expiring in 2 days -> red badge; try an expired date and a selling price >= original price -> blocked.
3. Register a customer -> allow location (or enter a PIN) -> product appears with distance.
4. Add to cart, place order -> shop sees it, accepts, marks ready, completes; stock drops on placement and returns on reject/cancel.
5. Order the last unit from two browsers at once -> exactly one succeeds.
6. Save a shop as a customer, list or restock a deal as that shop, and confirm the customer receives an in-app alert.
7. Complete an order and verify that only its customer can submit one review; confirm the rating appears on the shop.
8. Configure shop hours, view them on its public page, and verify completed-order impact totals.
9. Accept an order, verify the pickup deadline is 24 hours later, and confirm expired reservations are cancelled and stock is released by the background job.
10. Set a customer's nearby radius in Account; confirm Expiring soon, Best discounts, and Recently added stay within it and use their respective sort orders. Search an area, city, or PIN in product filters and confirm results come from that place.
11. Set a customer's profile city to a town with products outside the nearby radius; confirm the separate hometown rail still shows matching products and opens a place-filtered results page.
12. Register one customer and one shopkeeper account with the same email, verify login and password reset target the selected role, and confirm a duplicate registration for the same role is rejected.
13. Request a password reset for an account, enter the emailed six-digit OTP and new password in the app, confirm the OTP expires after 10 minutes and is blocked after five incorrect attempts, and verify existing sessions are invalidated.
13. Favorite a shop with email alerts enabled, add a product, and confirm one in-app alert and one email; disable email alerts in Account and verify in-app alerts still work.
