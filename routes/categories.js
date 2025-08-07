// const { layout } = require('ejs-mate');
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const router = express.Router();
require("dotenv").config(); 
const db = new sqlite3.Database(process.env.DB_PATH || './bookkeeping.db');

// List all categories
router.get('/', (req, res) => {
  db.all("SELECT * FROM categories ORDER BY type, name", (err, categories) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    res.render('categories/index', {
      title: 'Categories',
      categories,
      layout:"layout"
    });
  });
});

// Show add category form
router.get('/new', (req, res) => {
  res.render('categories/new', {
    title: 'Add Category',
    layout:"layout"
  });
});

// Create new category
router.post('/', (req, res) => {
  const { name, type } = req.body;

  db.run("INSERT INTO categories (name, type) VALUES (?, ?)", [name, type], (err) => {
    if (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(400).send('Category name already exists');
      }
      console.error(err);
      return res.status(500).send('Database error');
    }

    res.redirect('/categories');
  });
});

// Show edit category form
router.get('/:id/edit', (req, res) => {
  const categoryId = req.params.id;

  db.get("SELECT * FROM categories WHERE id = ?", [categoryId], (err, category) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    if (!category) {
      return res.status(404).send('Category not found');
    }

    res.render('categories/edit', {
      title: 'Edit Category',
      category,
      layout:"layout"
    });
  });
});

// Update category
router.put('/:id', (req, res) => {
  const categoryId = req.params.id;
  const { name, type } = req.body;

  db.run("UPDATE categories SET name = ?, type = ? WHERE id = ?", [name, type, categoryId], (err) => {
    if (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(400).send('Category name already exists');
      }
      console.error(err);
      return res.status(500).send('Database error');
    }

    res.redirect('/categories');
  });
});

// Delete category
router.delete('/:id', (req, res) => {
  const categoryId = req.params.id;

  // Check if category has transactions
  db.get("SELECT COUNT(*) as count FROM transactions WHERE category_id = ?", [categoryId], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }

    if (result.count > 0) {
      return res.status(400).send('Cannot delete category with existing transactions');
    }

    db.run("DELETE FROM categories WHERE id = ?", [categoryId], (err) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Database error');
      }

      res.redirect('/categories');
    });
  });
});

module.exports = router;