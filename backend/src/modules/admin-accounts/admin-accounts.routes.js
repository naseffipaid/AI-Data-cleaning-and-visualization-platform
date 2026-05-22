import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireAccountKind } from '../../middleware/require-account-kind.middleware.js';
import { requireRole } from '../../middleware/require-role.middleware.js';
import { createAccount, assignRoles } from './admin-accounts.controller.js';

const router = Router();

router.post(
  '/accounts',
  requireAuth,
  requireAccountKind(['staff', 'service']),
  requireRole(['admin']),
  createAccount
);

router.post(
  '/accounts/:accountId/roles',
  requireAuth,
  requireAccountKind(['staff', 'service']),
  requireRole(['admin']),
  assignRoles
);

export default router;