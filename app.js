const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const methodOverride = require('method-override');
const path = require('path');
var helmet = require('helmet');
require("dotenv").config();
const app = express();
const PORT = process.env.PORT || 3000;
var expresssLayouts = require('express-ejs-layouts');

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(expresssLayouts);
app.use(helmet());
// Routes
app.use('/', require('./routes/dashboard'));
app.use('/transactions', require('./routes/transactions'));
app.use('/categories', require('./routes/categories'));
app.use('/reports', require('./routes/reports'));
// Error handling
// 404 handler (add this before the error handler)
app.use((req, res, next) => {
  res.status(404).render('error', {
    title: '404 Not Found',
    layout: 'layout',
    error: 'The page you are looking for does not exist.'
  });
});

// Error handling (keep this last)
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', {
    title: 'Error',
    layout: 'layout',
    error: err.message || 'An unexpected error occurred'
  });
});
// Start server
app.listen(PORT, () => {
  console.log(`Bookkeeping app running on http://localhost:${PORT}`);
});

module.exports = app;