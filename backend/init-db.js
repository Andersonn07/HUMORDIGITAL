const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database file path
const dbPath = path.resolve(__dirname, 'session.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Failed to connect to SQLite database:', err.message);
    process.exit(1);
  }
  console.log('Connected to SQLite database at', dbPath);
});

// Create users table if not exists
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
  console.log('Users table is ready.');
  db.close();
});
