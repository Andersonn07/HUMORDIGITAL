const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());

// Initialize SQLite database
const dbPath = path.resolve(__dirname, 'session.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Failed to connect to SQLite database:', err.message);
    process.exit(1);
  }
  console.log('Connected to SQLite database at', dbPath);
});

// Ensure users table exists
const createTableSql = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId TEXT NOT NULL UNIQUE,
  token TEXT,
  name TEXT,
  email TEXT,
  createdAt DATETIME DEFAULT (datetime('now'))
);
`;

db.exec(createTableSql, (err) => {
  if (err) {
    console.error('Error creating users table:', err.message);
    process.exit(1);
  }
  console.log('Users table ready');
});

// Upsert user session data (login / register)
app.post('/session', (req, res) => {
  const { userId, token, name, email } = req.body;
  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }
  const sql = `INSERT INTO users (userId, token, name, email)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(userId) DO UPDATE SET
                 token=excluded.token,
                 name=excluded.name,
                 email=excluded.email`;
  db.run(sql, [userId, token || null, name || null, email || null], function (err) {
    if (err) {
      console.error('DB error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    return res.json({ success: true, id: this.lastID });
  });
});

// Optional explicit registration endpoint (reject if exists)
app.post('/register', (req, res) => {
  const { userId, token, name, email } = req.body;
  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }
  // Check existence
  db.get('SELECT userId FROM users WHERE userId = ?', [userId], (err, row) => {
    if (err) {
      console.error('DB error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    if (row) {
      return res.status(409).json({ error: 'User already exists' });
    }
    const sql = `INSERT INTO users (userId, token, name, email) VALUES (?, ?, ?, ?)`;
    db.run(sql, [userId, token || null, name || null, email || null], function (err) {
      if (err) {
        console.error('DB error:', err.message);
        return res.status(500).json({ error: err.message });
      }
      return res.status(201).json({ success: true, id: this.lastID });
    });
  });
});
// Retrieve session data (optional)
app.get('/session/:userId', (req, res) => {
  const { userId } = req.params;
  db.get('SELECT * FROM users WHERE userId = ?', [userId], (err, row) => {
    if (err) {
      console.error('DB error:', err.message);
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json(row);
  });
});

app.listen(PORT, () => {
  console.log(`Backend server listening on http://localhost:${PORT}`);
});
