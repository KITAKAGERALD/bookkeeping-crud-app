const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const router = express.Router();
require("dotenv").config(); 
const db = new sqlite3.Database(process.env.DB_PATH || './bookkeeping.db');

// Dashboard route
router.get('/', (req, res) => {
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
  
  // Get monthly summary
  const monthlyQuery = `
    SELECT 
      type,
      SUM(amount) as total
    FROM transactions 
    WHERE strftime('%Y-%m', transaction_date) = ?
    GROUP BY type
  `;

  // Get recent transactions
  const recentQuery = `
    SELECT t.*, c.name as category_name 
    FROM transactions t 
    LEFT JOIN categories c ON t.category_id = c.id 
    ORDER BY t.transaction_date DESC, t.created_at DESC 
    LIMIT 10
  `;

  // Get total balance
  const balanceQuery = `
    SELECT 
      SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END) as balance
    FROM transactions
  `;

  db.get(balanceQuery, (err, balanceResult) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    db.all(monthlyQuery, [currentMonth], (err, monthlyResults) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Database error');
      }

      db.all(recentQuery, (err, recentTransactions) => {
        if (err) {
          console.error(err);
          return res.status(500).send('Database error');
        }

        const monthlyIncome = monthlyResults.find(r => r.type === 'income')?.total || 0;
        const monthlyExpenses = monthlyResults.find(r => r.type === 'expense')?.total || 0;
        const totalBalance = balanceResult?.balance || 0;

        res.render('dashboard', {
          title: 'Dashboard',
          totalBalance,
          monthlyIncome,
          monthlyExpenses,
          monthlyNet: monthlyIncome - monthlyExpenses,
          recentTransactions,
          currentMonth,
            layout:"layout"
        });
      });
    });
  });
});

module.exports = router;