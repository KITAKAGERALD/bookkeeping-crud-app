const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const router = express.Router();
require("dotenv").config(); 
const db = new sqlite3.Database(process.env.DB_PATH || './bookkeeping.db');

// Reports dashboard
router.get('/', (req, res) => {
  const year = req.query.year || new Date().getFullYear();
  
  // Monthly summary for the year
  const monthlyQuery = `
    SELECT 
      strftime('%m', transaction_date) as month,
      type,
      SUM(amount) as total
    FROM transactions 
    WHERE strftime('%Y', transaction_date) = ?
    GROUP BY strftime('%m', transaction_date), type
    ORDER BY month
  `;

  // Category summary for the year
  const categoryQuery = `
    SELECT 
      c.name as category_name,
      c.type,
      SUM(t.amount) as total,
      COUNT(t.id) as transaction_count
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE strftime('%Y', t.transaction_date) = ?
    GROUP BY c.id, c.name, c.type
    ORDER BY total DESC
  `;

  // Yearly totals
  const yearlyQuery = `
    SELECT 
      type,
      SUM(amount) as total
    FROM transactions 
    WHERE strftime('%Y', transaction_date) = ?
    GROUP BY type
  `;

  db.all(monthlyQuery, [year.toString()], (err, monthlyData) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    db.all(categoryQuery, [year.toString()], (err, categoryData) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Database error');
      }

      db.all(yearlyQuery, [year.toString()], (err, yearlyData) => {
        if (err) {
          console.error(err);
          return res.status(500).send('Database error');
        }

        // Process monthly data
        const months = Array.from({length: 12}, (_, i) => {
          const month = String(i + 1).padStart(2, '0');
          const income = monthlyData.find(d => d.month === month && d.type === 'income')?.total || 0;
          const expense = monthlyData.find(d => d.month === month && d.type === 'expense')?.total || 0;
          return {
            month: new Date(year, i).toLocaleDateString('en-US', { month: 'short' }),
            income,
            expense,
            net: income - expense
          };
        });

        const yearlyIncome = yearlyData.find(d => d.type === 'income')?.total || 0;
        const yearlyExpense = yearlyData.find(d => d.type === 'expense')?.total || 0;

        res.render('reports/index', {
          title: 'Reports',
          year: parseInt(year),
          months,
          categoryData,
          yearlyIncome,
          yearlyExpense,
          yearlyNet: yearlyIncome - yearlyExpense,
           layout:"layout"
        });
      });
    });
  });
});

module.exports = router;