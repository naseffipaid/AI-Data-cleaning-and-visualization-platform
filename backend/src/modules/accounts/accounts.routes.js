import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { me } from './accounts.controller.js';

const router = Router();

router.get('/me', requireAuth, me);

export default router;