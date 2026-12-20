# TableGo

QR menu ordering for restaurants: guests scan the QR card on
their table, order from their phone without an account, and pay
at the cashier. Staff manage orders, menu, tables, and reports
from one dashboard.

![TableGo dashboard](docs/screenshots/dashboard.png)

## Features

- **Table QR ordering** — every table gets a print-ready QR card.
  Guests scan it, land on the menu locked to their table, add
  dishes with notes, and send the order without an account.
- **Order tracking** — guests follow their last order on their
  phone: new, cooking, then completed.
- **Dashboard** — orders and revenue today with a 7-day chart,
  order status donut, revenue for the last 7 days, the kitchen
  queue, sales by category, and the latest orders.
- **Orders** — incoming orders with table, guest name, items, and
  notes. Staff start cooking, complete, or cancel each order.
- **Menu** — categories and dishes with photo, description, and
  price, plus a sold-out switch per dish.
- **Tables & QR** — add tables and download a print-ready QR card
  per table, or an A4 sheet with four cards and cut lines. The QR
  always points at the address the app is running on.
- **Reports** — sales this week day by day, best sellers this
  week, and sales by category, computed from real orders.
- **Settings** — restaurant name, tagline, and cover photo shown
  to guests, plus staff accounts for admin, cashier, and kitchen.
- **Accounts & security** — username and password sign-in for
  staff. Guests never need an account to order.
- **Dark mode** — light and dark themes, remembered on your device.

## Screenshots

<table>
  <tr>
    <th width="50%">Customer menu</th>
    <th width="50%">Dashboard</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/customer-menu.png" alt="TableGo customer menu after scanning a table QR" width="100%"></td>
    <td><img src="docs/screenshots/dashboard.png" alt="TableGo dashboard" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Orders</th>
    <th width="50%">Menu</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/orders.png" alt="TableGo incoming orders" width="100%"></td>
    <td><img src="docs/screenshots/menu.png" alt="TableGo menu management" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Tables &amp; QR</th>
    <th width="50%">Reports</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/tables.png" alt="TableGo tables and QR cards" width="100%"></td>
    <td><img src="docs/screenshots/reports.png" alt="TableGo weekly sales reports" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Settings</th>
    <th width="50%">Sign in</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/settings.png" alt="TableGo restaurant and account settings" width="100%"></td>
    <td><img src="docs/screenshots/login.png" alt="TableGo staff sign-in screen" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Dark mode</th>
    <th width="50%"></th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/dashboard-dark.png" alt="TableGo dashboard in dark mode" width="100%"></td>
    <td></td>
  </tr>
</table>

## Tech stack

- **Laravel 13** (PHP 8.3) for the backend, auth, and permissions
- **React 19** with **Inertia** for the interface, in one repo
- **Tailwind CSS 4** for styling, **Vite** for the frontend build
- **SQLite** by default for the database

## Run locally

You need PHP 8.2+ with the usual Laravel extensions, Composer, and
Node.js.

```bash
git clone https://github.com/wahyudi404/tablego.git
cd tablego
composer install
npm install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
npm run build
php artisan serve
```

Open <http://127.0.0.1:8000> for the customer menu. Staff sign in
at <http://127.0.0.1:8000/login> with the seeded admin account:

- Username: `admin`
- Password: `admin`

Seeded cashier and kitchen accounts are `kasir` / `kasir` and
`dapur` / `dapur`. Change the passwords in Settings after the
first sign in, then add your categories, dishes, and tables, and
print the QR card for every table.

For local development with hot reload, run `npm run dev` in a
second terminal instead of `npm run build`.

## Production

Build the frontend and run migrations against your database:

```bash
npm run build
php artisan migrate --seed
```

Set `APP_ENV=production` and `APP_DEBUG=false` in `.env`, and
point your web server at the `public` directory. SQLite works for
a single restaurant; switch `DB_CONNECTION` in `.env` if you
prefer another database. Serve the app over HTTPS in production
so session cookies stay secure.

When deploying behind a domain or proxy, set `APP_URL` and
`ASSET_URL` in `.env` to the public URL, then run
`php artisan config:clear` and restart the app. Otherwise the
page can load blank because the CSS and JavaScript URLs point at
the internal address (for example `127.0.0.1:8000`) that visitors'
browsers cannot reach. Table QR cards always use the address the
app is opened on, so print them from your public domain.

## Environment variables

| Variable        | Required | Description                                  |
| --------------- | -------- | -------------------------------------------- |
| `APP_KEY`       | Yes      | Generated by `php artisan key:generate`.     |
| `APP_URL`       | No       | Public app URL (default localhost:8000).     |
| `ASSET_URL`     | No       | Public asset URL (set behind a proxy).       |
| `APP_TIMEZONE`  | No       | Timezone for sales dates (default Jakarta).  |
| `DB_CONNECTION` | No       | Database driver (default `sqlite`).          |

See [`.env.example`](.env.example). Never commit a real `.env` file.

## Commands

| Command                    | What it does                          |
| -------------------------- | ------------------------------------- |
| `php artisan serve`        | Start the development server          |
| `npm run dev`              | Frontend dev server with hot reload   |
| `npm run build`            | Build the frontend for production     |
| `php artisan migrate --seed` | Create tables and staff accounts    |
| `php artisan test`         | Run the test suite                    |

## Project structure

```text
tablego/
├── app/                # controllers and models
├── database/           # migrations and seeders
├── resources/js/       # React pages (Customer, Login, Admin) via Inertia
├── routes/             # web routes
├── tests/              # feature tests
└── docs/screenshots/   # README screenshots
```

## Testing

```bash
php artisan test
```

The feature tests cover the clean-install staff accounts, staff
sign-in, guest ordering without an account, order tracking, the
three-stage order flow, and menu, table, and settings management.

## License

[MIT](LICENSE) © Wahyudi
