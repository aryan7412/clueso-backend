import crypto from 'crypto';
import bcrypt from 'bcrypt';
import db from '../utils/db.js';
import { sendResetEmail } from '../utils/mailer.js';

export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const [users] = await db
      .promise()
      .query('SELECT id FROM users WHERE email = ?', [email]);

    if (users.length === 0) {
      // Do NOT reveal user existence
      return res.json({ message: 'If user exists, reset email sent' });
    }

    const user = users[0];

    // Generate token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    const expiry = Date.now() + 15 * 60 * 1000; // 15 min

    // Save hashed token
    await db
      .promise()
      .query(
        'UPDATE users SET reset_token=?, reset_token_expiry=? WHERE id=?',
        [hashedToken, expiry, user.id]
      );

    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

    await sendResetEmail(email, resetLink);

    res.json({ message: 'If user exists, reset email sent' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const resetPassword = async (req, res) => {
  const { token, password } = req.body;

  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  try {
    const [users] = await db
      .promise()
      .query(
        'SELECT id FROM users WHERE reset_token=? AND reset_token_expiry > ?',
        [hashedToken, Date.now()]
      );

    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired token' });
    }

    const user = users[0];
    const hashedPassword = await bcrypt.hash(password, 10);

    await db
      .promise()
      .query(
        `UPDATE users 
         SET password=?, reset_token=NULL, reset_token_expiry=NULL 
         WHERE id=?`,
        [hashedPassword, user.id]
      );

    res.json({ message: 'Password reset successful' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
