# Inventory Dashboard (React + Express + PostgreSQL)

- **Frontend:** `client/index.html` (single-file React 18 dashboard)
- **Backend:** `server/server.js` (single-file Express API)
- **Database:** `docker-compose.yml` + `init.sql` (PostgreSQL 16)
- **Tests:** `server/test.js`

## Setup & Run

1. Start PostgreSQL:
   ```bash
   docker compose up -d
   ```
2. Configure environment and start the server:
   ```bash
   cd server
   cp .env.example .env
   npm install
   npm start
   ```
3. Open `http://localhost:3000`.
4. Run tests:
   ```bash
   cd server
   npm test
   ```

## SQL Table & Parameterized Insert

```sql
CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL CHECK (char_length(trim(name)) > 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

```js
await pool.query(
  'INSERT INTO items (name, quantity) VALUES ($1, $2) RETURNING id, name, quantity, created_at',
  [value.name, value.quantity]
);
```

## Valid & Invalid Requests

- **Valid (`201 Created`):**
  `POST /api/items` with `{"name":"  Fictional Widget  ","quantity":5}` → saves `"Fictional Widget"` with quantity `5`.
- **Invalid (`400 Bad Request`):**
  `POST /api/items` with `{"name":"   ","quantity":-2}` → returns `{"error":"Item name is required and cannot be empty."}`.
- **Verification:** `server/test.js` queries PostgreSQL (`SELECT COUNT(*)::int AS count FROM items WHERE trim(name) = '' OR quantity <= 0`) and asserts `count === 0`.
