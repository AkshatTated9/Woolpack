const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { app, pool } = require('./server');

let server;
let baseUrl;

describe('Items API (POST & GET)', () => {
  before(async () => {
    await pool.query('TRUNCATE TABLE items RESTART IDENTITY');
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://localhost:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  });

  it('GET /api/items returns empty list initially', async () => {
    const res = await fetch(`${baseUrl}/api/items`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.deepEqual(data.items, []);
  });

  it('POST /api/items saves a valid item and trims the name', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '  Fictional Widget  ', quantity: 5 }),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.item.name, 'Fictional Widget');
    assert.equal(data.item.quantity, 5);
  });

  it('POST /api/items accepts a positive whole-number string quantity', async () => {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Fictional Gear', quantity: '3' }),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.item.name, 'Fictional Gear');
    assert.equal(data.item.quantity, 3);
  });

  it('POST /api/items rejects whitespace-only name and missing name', async () => {
    for (const payload of [{ name: '   ', quantity: 2 }, { quantity: 2 }]) {
      const res = await fetch(`${baseUrl}/api/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 400);
      const data = await res.json();
      assert.match(data.error, /Item name is required/i);
    }
  });

  it('POST /api/items rejects zero, negative, decimal, and non-numeric quantities', async () => {
    for (const quantity of [0, -2, 2.5, 'abc', '']) {
      const res = await fetch(`${baseUrl}/api/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Fictional Bolt', quantity }),
      });
      assert.equal(res.status, 400);
      const data = await res.json();
      assert.match(data.error, /positive whole number/i);
    }
  });

  it('GET /api/items returns only valid saved items newest first', async () => {
    const res = await fetch(`${baseUrl}/api/items`);
    assert.equal(res.status, 200);
    const data = await res.json();

    assert.equal(data.items.length, 2);
    assert.equal(data.items[0].name, 'Fictional Gear');
    assert.equal(data.items[1].name, 'Fictional Widget');

    const dbCheck = await pool.query(
      "SELECT COUNT(*)::int AS count FROM items WHERE trim(name) = '' OR quantity <= 0 OR name = 'Fictional Bolt'"
    );
    assert.equal(dbCheck.rows[0].count, 0);
  });
});
