-- Table definition for inventory items
CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL CHECK (char_length(trim(name)) > 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Documented parameterized INSERT example (used by server.js via pg):
-- INSERT INTO items (name, quantity) VALUES ($1, $2) RETURNING id, name, quantity, created_at;
