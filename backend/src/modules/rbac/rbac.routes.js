import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireAccountKind } from '../../middleware/require-account-kind.middleware.js';
import { access } from './rbac.controller.js';

const router = Router();

router.get('/access', requireAuth, requireAccountKind(['staff', 'service']), access);

export default router;