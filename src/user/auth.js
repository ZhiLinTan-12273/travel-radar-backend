// src/user/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db'); // connect to Supabase

// 1. GET /users , when user login will check all of the list in database
router.get('/', async (req, res) => {
  try {
    const result = await db.query('SELECT id, name, created_at FROM users ORDER BY id ASC;');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Database query failed' });
  }
});

// 2. POST /users ：for user create the new account and write it to database
router.post('/', async (req, res) => {
  const { name, password } = req.body;

  if (!name || !password) {
    return res.status(400).json({ error: 'Name and password are required' });
  }

  try {
    // Check for duplicate user accounts
    const checkUser = await db.query('SELECT id FROM users WHERE name = $1;', [name.trim()]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ error: 'Username already exist' });
    }

    // Password Encryption (Hash)
    const hashedPassword = await bcrypt.hash(password, 10);

    // write into Supabase dataset
    const insertQuery = `
      INSERT INTO users (name, password)
      VALUES ($1, $2)
      RETURNING id, name, created_at;
    `;
    const result = await db.query(insertQuery, [name.trim(), hashedPassword]);

    res.status(201).json({
      message: 'User registered successfully into Supabase!',
      user: result.rows[0]
    });
  } catch (err) {
    console.error('Register fail:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// 3. POST /users/login ： for Login 
router.post('/login', async (req, res) => {
  const { name, password } = req.body;

  if (!name || !password) {
    return res.status(400).json({ error: 'Name and password are required' });
  }

  try {
    // check the user from supabase
    const result = await db.query('SELECT * FROM users WHERE name = $1;', [name.trim()]);
    const user = result.rows[0];

    if (!user) {
      return res.status(400).json({ error: 'Cannot find user' });
    }

    // compare the accout name and password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (isPasswordValid) {
      res.json({
        message: 'Successful',
        user: {
          id: user.id,
          name: user.name
        }
      });
    } else {
      res.status(401).json({ error: 'Password incorrect' });
    }
  } catch (err) {
    console.error('login unsuccessfully:', err);
    res.status(500).json({ error: 'Login error' });
  }
});

module.exports = router;