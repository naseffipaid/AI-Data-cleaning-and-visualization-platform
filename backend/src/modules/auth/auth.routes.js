import { Router } from 'express';
import {
  signup,
  login,
  googleAuth,
  verifyEmail,
  requestEmailVerification,
  logout,
} from './auth.controller.js';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.post('/google', googleAuth);
router.post('/verify-email', verifyEmail);
router.post('/request-email-verification', requestEmailVerification);
router.post('/logout', logout);

export default router;