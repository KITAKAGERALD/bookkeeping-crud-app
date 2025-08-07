const db = new sqlite3.Database(process.env.DB_PATH||'./bookkeeping.db');

// Initialize database tables
db.serialize(() => {
  // Categories table
  db.run(`CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    type TEXT CHECK(type IN ('income', 'expense')) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Transactions table
  db.run(`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    type TEXT CHECK(type IN ('income', 'expense')) NOT NULL,
    category_id INTEGER,
    transaction_date DATE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories (id)
  )`);

  // Insert default categories
  const defaultCategories = [
    ['Salary', 'income'],
    ['Freelance', 'income'],
    ['Investment', 'income'],
    ['Food & Dining', 'expense'],
    ['Transportation', 'expense'],
    ['Utilities', 'expense'],
    ['Entertainment', 'expense'],
    ['Healthcare', 'expense'],
    ['Shopping', 'expense']
  ];

  const stmt = db.prepare("INSERT OR IGNORE INTO categories (name, type) VALUES (?, ?)");
  defaultCategories.forEach(category => {
    stmt.run(category);
  });
  stmt.finalize();
});

