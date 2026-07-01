import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,50}$/;
const BCRYPT_ROUNDS = 10;
const TOKEN_EXPIRY = '7d';

function createToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      displayName: user.display_name,
    },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY },
  );
}

function formatUser(row) {
  return {
    id: row.id,
    displayName: row.display_name,
    username: row.username,
  };
}

router.post('/register', async (req, res) => {
  const { displayName, username, password } = req.body ?? {};

  if (!displayName?.trim() || !username?.trim() || !password) {
    return res.status(400).json({ error: 'Display name, username, and password are required' });
  }

  if (!USERNAME_PATTERN.test(username)) {
    return res.status(400).json({
      error: 'Username must be 3-50 characters and contain only letters, numbers, or underscores',
    });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const [result] = await pool.query(
      'INSERT INTO users (display_name, username, password_hash) VALUES (?, ?, ?)',
      [displayName.trim(), username.trim(), passwordHash],
    );

    const user = {
      id: result.insertId,
      display_name: displayName.trim(),
      username: username.trim(),
    };

    const token = createToken(user);
    return res.status(201).json({ token, user: formatUser(user) });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Username is already taken' });
    }
    console.error('Register failed:', error.message);
    return res.status(500).json({ error: 'Could not create account' });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body ?? {};

  if (!username?.trim() || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, display_name, username, password_hash FROM users WHERE username = ?',
      [username.trim()],
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = createToken(user);
    return res.json({ token, user: formatUser(user) });
  } catch (error) {
    console.error('Login failed:', error.message);
    return res.status(500).json({ error: 'Could not log in' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
