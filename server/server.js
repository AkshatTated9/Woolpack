require('dotenv').config();
const path = require('path');
const express = require('express');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

console.log(process.env.PORT)
const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT),
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
});

app.use(express.json());

/**
 * Validate and normalize item input.
 * Rules:
 * - name: required string, trimmed, non-empty
 * - quantity: positive whole number (integer > 0)
 */
function validateItem(body) {
  const rawName = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!rawName) {
    return { error: 'Item name is required and cannot be empty.' };
  }

  const rawQty = body?.quantity;
  const qty =
    typeof rawQty === 'number'
      ? rawQty
      : typeof rawQty === 'string' && rawQty.trim() !== ''
        ? Number(rawQty)
        : NaN;

  if (!Number.isInteger(qty) || qty <= 0) {
    return { error: 'Quantity must be a positive whole number.' };
  }

  return { value: { name: rawName, quantity: qty } };
}

// Serve the single-file React UI
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});

// List items (used to inspect saved records)
app.get('/api/items', async (_req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, quantity, created_at FROM items ORDER BY id DESC'
    );
    res.json({ items: result.rows });
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Failed to fetch items.' });
  }
});

// Create item endpoint with server-side validation and parameterized SQL insert
app.post('/api/items', async (req, res) => {
  const { error, value } = validateItem(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const result = await pool.query(
      'INSERT INTO items (name, quantity) VALUES ($1, $2) RETURNING id, name, quantity, created_at',
      [value.name, value.quantity]
    );
    return res.status(201).json({
      message: 'Item saved successfully.',
      item: result.rows[0],
    });
  } catch (err) {
    console.error('Database error:', err);
    return res.status(500).json({ error: 'Failed to save item.' });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = { app, pool, validateItem };
