# Dev end-to-end tests: staff login (KAN-170), staff users (KAN-171), roles and scope (KAN-172), audit log (KAN-173), cities (KAN-267), dark stores (KAN-268), service areas and timings (KAN-269), vendor applications (KAN-322), vendors (KAN-323), catalog masters (KAN-380), products and photos (KAN-381), prices (KAN-449), fees and commission (KAN-450), coupons (KAN-451), customer prices (KAN-452)

`pnpm test:e2e:dev` runs `e2e-dev/*.spec.ts` with Playwright against the **real dev stack**:
browser -> https://admin.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend `/admin/v1/auth`.
It is not part of CI: it needs real accounts and reads the reset email from the backend worker log.

Covers: wrong password, login (httpOnly cookies, /api/auth/me from the backend), silent refresh of an
expired access token (page load and in-page call), refresh token reuse = whole session ends,
sign out revokes the session in the backend, reset password by email link (single use) + new login.

`staff-users.spec.ts` (KAN-171): the first account creates a staff user in the real form (role
Support), sees it in the list, the invite email's `/set-password` link sets the password in a second
browser, the new user signs in, the admin deactivates them, their open session is gone at once and
sign-in is refused. Each run leaves one deactivated `e2e-invite-<time>@kiranamart.test` user behind
(staff users are never deleted). The first account needs `access.users.*` (super admin has it).

`roles-access.spec.ts` (KAN-172): three roles sign in. Super admin sees every R1 module and opens
New role; city head sees its menus only, gets the 403 page (with "Needs: <code>") on Finance and New
role, and its staff users list shows only its city (`Scope Alpha`, city A); `Scope Beta` (city B)
opened by URL is "Staff user not found". Support sees Support/Orders/Customers and gets 403 on Access
Control and Finance. The super admin creates the two scope users once through the API (invited, no
role) and reuses them on later runs.

`audit-log.spec.ts` (KAN-173): the first account types one wrong password, signs in, renames the
staff user `Audit Trail` (`e2e-audit@kiranamart.test`, made on the first run) and changes the custom
role `Audit Watchers` while the audit log is open. The log shows the sign-in, the staff user change
and, without a reload, the role change within 60 s (the first page refreshes every 30 s); the drawer
shows the permission change and `?action=auth.login_failed` the failed sign-in. Last it reads every
entry of the last 7 days through the API and fails if the typed passwords, this browser's session
cookies (access + refresh token) or anything shaped like a token, password hash or JWT is in it.
Uses only `E2E_STAFF_*` (super admin), no mail log. Only this file: `pnpm test:e2e:dev audit-log`.

`cities.spec.ts` (KAN-267): the super admin adds a city in the real form, is stopped when adding it
again, edits it, is stopped when a second tab saved first, and reads the change history. Then they pick
the city for the test city head in Roles and access; the city head sees only that city, can edit it, and
can't add one (403) or open another one ("City not found"). Uses `E2E_STAFF_*` and
`E2E_ROLES_PASSWORD` (the KAN-172 city head), no mail log. Every run leaves one `Test City <code>`
(Coming soon, at sea west of Lakshadweep; cities are never deleted). Only this file:
`pnpm test:e2e:dev cities`. Wait a minute between runs: the backend allows 120 calls per minute per
staff user, and over that the admin web ends in a redirect loop.

`stores.spec.ts` (KAN-268): the super admin searches an address on Google Maps, places the pin, creates the
store, is stopped when adding it again, moves the pin, opens and closes the store and reads the change history.
Then they pick the store for a store manager in Roles and access. Uses only `E2E_STAFF_*`, no mail log. Needs both
Google keys on dev (qc-gitops `docs/google-maps.md`). Every run leaves one closed store `Test Store <letters>` at
sea in `Test City Stores` (Coming soon); the city and the staff user `Store Scope` are made once. The service area
and timings are set through the API here, `service-areas.spec.ts` tests their screens. Only this file: `pnpm test:e2e:dev stores`.
Local run with the drawn map: start the app with `MAP_PROVIDER=fake` and set `E2E_MAP_PROVIDER=fake`.

`service-areas.spec.ts` (KAN-269): the super admin draws a service area on the map, sees the same corners after a
reload, trims an area that overlaps a neighbour, makes it smaller, closes a weekday, and adds and ends a closure for
today. After every save the public serviceability check (customer API, no login) must give the new answer, for places
inside and outside. The backend also refuses an overlap that the open page did not know of, and a save after somebody
else's. Uses only `E2E_STAFF_*`, no mail log. Needs the Google browser key on dev (qc-gitops `docs/google-maps.md`).
Leaves nothing new behind: `Test City Areas` (ZZW, at sea) and its two stores are made on the first run and used again.
The city is live and the stores are open only during a run; if a run is killed half way, run it again or set the city
to Coming soon by hand. Not two runs at once, and not in the last minutes before midnight in India. Only this file:
`pnpm test:e2e:dev service-areas`. Wait a minute between runs. Local run: `MAP_PROVIDER=fake`, `E2E_MAP_PROVIDER=fake`
and `E2E_CUSTOMER_API_URL=http://127.0.0.1:8001/customer/v1`.

`vendor-applications.spec.ts` (KAN-322): a made-up shop registers through the public vendor API (SMS code, form,
five files straight to the private bucket). The super admin finds it in the list, opens the files (drawn from the
bucket, no storage address in the browser), marks four OK and asks for a new bank proof. The vendor gets the email and
sends a new file; the admin approves. The test checks that a second approve is refused (409), that there is one vendor,
that the approval email and SMS have the same set-password link, and that the owner can set a password and sign in.
Last it reads the audit log. Uses `E2E_STAFF_*` and, with kubectl, the SMS log of the API pod and the mail log of the
worker (`SMS_DRIVER=log`, `MAIL_MAILER=log`). The files must be in the bucket (`VENDOR_DOCUMENTS_DISK=media`, qc-gitops
`docs/kyc-files.md`). Every run leaves one vendor `Test Vendor <letters>` without a location in `Test City Vendors`
(Coming soon, made once). Only this file: `pnpm test:e2e:dev vendor-applications`. At most 15 runs an hour (SMS codes
per IP).

`vendors.spec.ts` (KAN-323): a made-up shop is approved, its owner sets a password, signs in, adds a location that takes
orders and a packer. The super admin sees all of it in the vendor list and on the four tabs. Then they suspend the
vendor: the open sessions of owner and packer end (401), signing in answers 403 `VENDOR_SUSPENDED`, and the owner gets
the SMS and email with the reason, without the internal note. Reactivating from the list lets both sign in with their
old passwords, and the location is open as before. Last it reads the audit log. Same needs and local setup as
`vendor-applications` (kubectl logs, private bucket). The vendor signs in through the public vendor API, so the
vendor portal is not needed. Every run leaves one active vendor `Test Vendor <letters>` with two logins and one
location, switched off, in `Test City Vendors`. Only this file: `pnpm test:e2e:dev vendors`. At most 10 runs an hour
(set-password calls per IP), and wait a minute between runs.

`catalog-masters.spec.ts` (KAN-380): the starter category tree is on the screen and in the customer API. The super admin
adds a category with two sub-categories, is refused when a name is taken, drags them into another order, hides one, and
is stopped when a colleague was faster (order and form). Customers must get every change at once. Then a brand, an
attribute and a tax class: added, refused when it exists, changed. A draft product uses them, so the GST change asks
first and nothing in use can be deleted. Last everything is deleted on the screens and the change history is read.
Uses only `E2E_STAFF_*`, no mail log. The tree must be there first (once):
`kubectl -n kiranamart-dev exec deploy/qc-backend-api -- php artisan catalog:seed-categories`.
Leaves nothing behind (a broken run is cleaned up by the next one), but customers can see `Test Category <letters>`
during a run. It waits once for a new minute, because of the 120 calls a minute. Pictures are not part of it:
`products` tests them. Only this file: `pnpm test:e2e:dev catalog-masters`. Wait a minute between runs. Local run:
`E2E_CUSTOMER_API_URL=http://127.0.0.1:8001/customer/v1`.

`products.spec.ts` (KAN-381): the super admin creates a product in the real form with two pack sizes and two photos (one of
about 9 MB, one cut to a square). The queue worker makes the shop sizes 160, 480 and 1200. The pictures come from the CDN
with a one-year cache header and `cf-cache-status: HIT`, and the CDN refuses originals and other folders. A new crop and a new
file get new addresses. A small photo is refused, the same file is found again, and a photo in use can't be deleted.
Uses only `E2E_STAFF_*`, no mail log. Needs `CATALOG_MEDIA_DISK=media` and a worker on queue `media` (qc-gitops
`docs/product-photos.md`). While `CATALOG_MEDIA_URL` is empty the pictures have signed links and the CDN test is skipped.
Deletes its product, brand and photos; a broken run is cleaned up by the next one. Only this file: `pnpm test:e2e:dev products`.
Wait a minute between runs. Local run: the S3 server of `vendor-applications` below, backend `.env` with
`CATALOG_MEDIA_DISK=media` and `QUEUE_CONNECTION=redis`, and `php artisan horizon`.

`product-requests.spec.ts` (KAN-382): a made-up shop asks for three products through the vendor API, with photos. The super
admin approves the first one in the real form with a new brand, adds the shop to that product for the second one (with a new
size) and rejects the third with a reason. The product is active in the master catalog with the copied photos, the shop has
listings to finish and gets an SMS each time, and a page opened before the decision is told that it is too late. Uses
`E2E_STAFF_*` and the SMS log, and needs the starter categories (`catalog:seed-categories`), `CATALOG_MEDIA_DISK=media` and a
worker on queue `media`. A product that was on sale can't be deleted, so every run leaves one hidden product with two photos,
its hidden brand and one test vendor; the tax class "Request Test Tax" is made once and stays.

`catalog-import.spec.ts` (KAN-382): a CSV file with good and bad rows. The page shows the problems before anything is saved,
the good products are imported, the error file is corrected and sent as it is, and the first file again adds nothing twice.
An export with one new price then changes only that product. Uses `E2E_STAFF_*` (the identifier must be the email address)
and the mail log: the email must link to the import page (`CATALOG_FILES_URL` of the backend). Needs a worker on queue
`files`. Deletes its products and brand. Wait a minute between runs, also between these two files: together they come near
the limit of 120 calls a minute.

`pricing.spec.ts` (KAN-449): the super admin sets a price in the store price list. Above the MRP it is refused, else it is in the
history and customers see it at once, on the category page and the product page of the shop (that test is **skipped until stock
(KAN-84) exists**; that ticket must give `E2E-PRICE-BASMATI-1KG` stock in the store `Area Test Main`). A price rule shows what
changes before it is saved, leaves prices set by hand alone, and the worker writes the others. A CSV file with 500 rows, 10 of them
wrong, ends with 490 prices, a report, an email and an error file, which goes back in once it is corrected. Uses `E2E_STAFF_*` (the
identifier must be the email address) and the mail log: the email must link to the price files page (`PRICING_FILES_URL` of the
backend). Needs the starter categories, `CATALOG_MEDIA_DISK=media` and a worker on queues `default`, `media` and `files`. It uses the
two stores of `service-areas`, so don't run both at once. The product `Price Test Basmati`, its brand and tax class are made once
and hidden after a run; the 25 draft products with the 500 SKUs are deleted. Takes about 1.5 minutes; wait a minute between runs.
Only this file: `pnpm test:e2e:dev pricing`. Local run: `E2E_SHOP_URL=http://localhost:3200` and the customer web on that port.

`fees.spec.ts` (KAN-450): the super admin gives the store `Area Test Main` its own delivery fee and changes it. The bill of customers
there must have it within a minute, with nothing restarted; the audit log and the change history must name the staff user. Then small
cart and handling fees of the city, a save after somebody else's, removing the own fees, a cash limit of the city, and a commission
rate of a test vendor. It never touches a default, so real customers and vendors notice nothing. The test with goods in the cart is
**skipped until stock (KAN-84) exists**, it uses the product of `pricing`. Uses `E2E_STAFF_*`, the two stores of `service-areas` (don't
run them at once) and a `Test Vendor <letters>` of an earlier run; without one it registers a new one, which needs what
`vendor-applications` needs. The product needs what `pricing` needs. Removes its settings at the end, but the lines in the history
and the audit log stay. Takes about 20 seconds; wait a minute between runs. Only this file: `pnpm test:e2e:dev fees`.

`coupons.spec.ts` (KAN-451): the super admin adds a percentage coupon for the store `Area Test Main` in the real form. Customers there
find it at once, those of the other store don't. Then every reason why a coupon does not work: cart too small, ended, not started,
switched off, other address, unknown, used before, used up; the shop's own API must pass the reason on. Two orders with the coupon
must be in the usage report, neither limit can be passed, and a cancelled order gives its use back. Stand-ins until the real parts
exist:
- **Orders (KAN-86):** the shop can't place one yet, so the test calls the contract that Orders will use (`ReserveCoupon`,
  `ReleaseCoupon`) with `artisan tinker` in the API pod (`E2E_ARTISAN_CMD`). The order numbers `E2E-...` lead nowhere.
- **Stock (KAN-84):** the test with goods in the cart is **skipped** until then, it uses the product of `pricing`.
- **Cart (KAN-85):** the cart page is empty until then, so the messages on the page are not tested here.

Uses `E2E_STAFF_*`, the SMS log (one customer signs in) and the two stores of `service-areas` (don't run them at once). Every run
leaves one test customer and one coupon `E2E...P`, switched off, with two uses in the report: a used coupon can't be deleted. Takes up
to 80 seconds, because a coupon has to end. Wait a minute between runs. Only this file: `pnpm test:e2e:dev coupons`.

`customer-prices.spec.ts` (KAN-452): the bill of a cart must be the one worked out by hand in qc-backend `docs/quotes.md`, "Worked
example": own fees and a 12% coupon in the store `Area Test Main`, three packs of 1 kg and one of 5 kg, ₹611.50 to pay. Then staff raise
one price: the answer must ask for a yes and have the old and new amounts, and a checkout that started before keeps the old bill. Last
the shop refuses a checkout for an empty cart. Stand-ins until the real parts exist:
- **Stock (KAN-84):** the first two tests are **skipped** until then; that ticket must give `E2E-PRICE-BASMATI-1KG` and
  `E2E-PRICE-BASMATI-5KG` at least 3 pieces in `Area Test Main`.
- **Cart (KAN-85):** the cart page is empty until then, so the notice on the page is not tested here. Add it when the cart is real.

Uses `E2E_STAFF_*`, the two stores of `service-areas` and the product of `pricing` (don't run them at once). Removes its fees and coupon.
Takes about 10 seconds; wait a minute between runs. Only this file: `pnpm test:e2e:dev customer-prices`.

## Accounts (once, in the dev api pod)
Two staff users. Passwords: 10+ chars, upper, lower, number. The first one needs a role that can
open /dashboard/overview: `--role=super_admin` once IAM-B3 (KAN-160) is merged (before that, drop the flag).
```bash
kubectl -n kiranamart-dev exec -it deploy/qc-backend-api -- php artisan identity:create-staff e2e@kiranamart.test "E2E Staff" --role=super_admin
kubectl -n kiranamart-dev exec -it deploy/qc-backend-api -- php artisan identity:create-staff e2e-reset@kiranamart.test "E2E Reset"
```
The reset test changes the second user's password on every run (nobody needs to know it).

KAN-172 roles test: two more accounts with the same password (`E2E_ROLES_PASSWORD`):
```bash
kubectl -n kiranamart-dev exec -it deploy/qc-backend-api -- php artisan identity:create-staff e2e-city-head@kiranamart.test "E2E City Head" --role=city_head --city=e2e-city-a
kubectl -n kiranamart-dev exec -it deploy/qc-backend-api -- php artisan identity:create-staff e2e-support@kiranamart.test "E2E Support" --role=support
```
Optional: `E2E_CITY_HEAD_IDENTIFIER`, `E2E_SUPPORT_IDENTIFIER`, `E2E_CITY_A` (default `e2e-city-a`,
must be the city head's `--city`), `E2E_CITY_B` (default `e2e-city-b`). Only this file:
`pnpm test:e2e:dev roles-access` (no mail log needed).

## Run (needs the SSH tunnel + KUBECONFIG of qc-infra-terraform docs/k3s.md, for kubectl logs)
```bash
export E2E_STAFF_IDENTIFIER=e2e@kiranamart.test
read -rsp 'E2E staff password: ' E2E_STAFF_PASSWORD; echo; export E2E_STAFF_PASSWORD
export E2E_RESET_EMAIL=e2e-reset@kiranamart.test
pnpm test:e2e:dev            # report: playwright-report-dev/index.html
```
| Variable | Default | Meaning |
|---|---|---|
| `E2E_BASE_URL` | `https://admin.130-210-93-66.sslip.io` | admin web to test |
| `E2E_MAIL_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=5m --tail=2000` | prints the mail log (MAIL_MAILER=log) |
| `E2E_SMS_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=5m --tail=5000` | prints the SMS log (SMS_DRIVER=log), KAN-322 |
| `E2E_ARTISAN_CMD` | `kubectl -n kiranamart-dev exec deploy/qc-backend-api -- php artisan` | runs the backend's artisan, for orders with a coupon (KAN-451); locally `php ../qc-backend/artisan` |
| `E2E_VENDOR_API_URL` | `https://api.130-210-93-66.sslip.io/vendor/v1` | where the test vendor registers, KAN-322 |
| `E2E_CUSTOMER_API_URL` | `https://api.130-210-93-66.sslip.io/customer/v1` | the public serviceability check (KAN-269), category tree (KAN-380), bill (KAN-450, KAN-452) and coupons (KAN-451) |
| `E2E_SHOP_URL` | `https://shop.130-210-93-66.sslip.io` | the shop, where customers must see a new price (KAN-449) use a coupon (KAN-451) and start a checkout (KAN-452) |
| `E2E_RESET_LINK` | - | once Brevo sends real emails: paste the reset link from the inbox instead of reading the log |

The invite test always reads the log (it invites a new made-up address each run), so with Brevo on
run it against a local backend. Only one file: `pnpm test:e2e:dev staff-users`.

Limits to keep in mind: 5 login tries per account per minute and 3 reset emails per account per hour
(backend, KAN-72/158). Wait a minute between runs, and at most 3 runs an hour.

Locally against `php artisan serve` (QUEUE_CONNECTION=sync, MAIL_MAILER=log):
`E2E_BASE_URL=http://localhost:3000 E2E_MAIL_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' pnpm test:e2e:dev`
(admin web started with `AUTH_MODE=laravel ADMIN_API_URL=http://127.0.0.1:8001`).

`vendor-applications` locally also needs an S3 server, for example `moto_server -p 5055` (Python package `moto[server]`)
with a bucket `kiranamart-dev-media`; backend `.env`: `VENDOR_DOCUMENTS_DISK=media`, `MEDIA_BUCKET=kiranamart-dev-media`,
`MEDIA_ENDPOINT=http://127.0.0.1:5055`, `MEDIA_ACCESS_KEY_ID=test`, `MEDIA_SECRET_ACCESS_KEY=test`; and
`E2E_VENDOR_API_URL=http://127.0.0.1:8001/vendor/v1 E2E_SMS_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log'`.
