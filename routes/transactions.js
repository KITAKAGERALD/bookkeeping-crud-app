const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const router = express.Router();
require("dotenv").config();
const db = new sqlite3.Database(process.env.DB_PATH || './bookkeeping.db');

// List all transactions
router.get('/', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 20;
  const offset = (page - 1) * limit;
  const search = req.query.search || '';
  const type = req.query.type || '';

  let query = `
    SELECT t.*, c.name as category_name 
    FROM transactions t 
    LEFT JOIN categories c ON t.category_id = c.id 
    WHERE 1=1
  `;
  let params = [];

  if (search) {
    query += ` AND t.description LIKE ?`;
    params.push(`%${search}%`);
  }

  if (type) {
    query += ` AND t.type = ?`;
    params.push(type);
  }

  query += ` ORDER BY t.transaction_date DESC, t.created_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  db.all(query, params, (err, transactions) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    // Get total count for pagination
    let countQuery = `SELECT COUNT(*) as total FROM transactions t WHERE 1=1`;
    let countParams = [];

    if (search) {
      countQuery += ` AND t.description LIKE ?`;
      countParams.push(`%${search}%`);
    }

    if (type) {
      countQuery += ` AND t.type = ?`;
      countParams.push(type);
    }

    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Database error');
      }

      const totalPages = Math.ceil(countResult.total / limit);

      res.render('transactions/index', {
        title: 'Transactions',
        transactions,
        currentPage: page,
        totalPages,
        search,
        type,
        layout: "layout"
      });
    });
  });
});

// Show add transaction form
router.get('/new', (req, res) => {
  db.all("SELECT * FROM categories ORDER BY type, name", (err, categories) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    res.render('transactions/new', {
      title: 'Add Transaction',
      categories
    });
  });
});

// Create new transaction
router.post('/', (req, res) => {
  const { description, amount, type, category_id, transaction_date } = req.body;

  const query = `
    INSERT INTO transactions (description, amount, type, category_id, transaction_date)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(query, [description, amount, type, category_id || null, transaction_date], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    res.redirect('/transactions');
  });
});

// Show edit transaction form
router.get('/:id/edit', (req, res) => {
  const transactionId = req.params.id;

  db.get("SELECT * FROM transactions WHERE id = ?", [transactionId], (err, transaction) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    if (!transaction) {
      return res.status(404).send('Transaction not found');
    }

    db.all("SELECT * FROM categories ORDER BY type, name", (err, categories) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Database error');
      }

      res.render('transactions/edit', {
        title: 'Edit Transaction',
        transaction,
        categories,
        layout:"layout"
      });
    });
  });
});

// Update transaction
router.put('/:id', (req, res) => {
  const transactionId = req.params.id;
  const { description, amount, type, category_id, transaction_date } = req.body;

  const query = `
    UPDATE transactions 
    SET description = ?, amount = ?, type = ?, category_id = ?, transaction_date = ?
    WHERE id = ?
  `;

  db.run(query, [description, amount, type, category_id || null, transaction_date, transactionId], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    res.redirect('/transactions');
  });
});

// Delete transaction
router.delete('/:id', (req, res) => {
  const transactionId = req.params.id;

  db.run("DELETE FROM transactions WHERE id = ?", [transactionId], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    res.redirect('/transactions');
  });
});

module.exports = router;