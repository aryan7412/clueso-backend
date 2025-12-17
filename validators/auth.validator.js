import { body } from 'express-validator';

export const signupValidator = [
  body('name')
    .trim()
    .escape()
    .notEmpty().withMessage('Name is required'),

  body('email')
    .normalizeEmail()
    .isEmail().withMessage('Invalid email'),

  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
];


export const loginValidator = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Invalid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];