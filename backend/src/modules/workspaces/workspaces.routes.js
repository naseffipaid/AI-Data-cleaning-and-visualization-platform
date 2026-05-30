import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  addSession,
  addWorkspace,
  activateWorkspace,
  archiveWorkspace,
  getSession,
  getSessions,
  getWorkspace,
  getWorkspaces,
  updateSession,
  updateWorkspace,
} from './workspaces.controller.js';

const router = Router();

router.post('/', requireAuth, addWorkspace);
router.get('/', requireAuth, getWorkspaces);

router.get('/:workspaceId', requireAuth, getWorkspace);
router.patch('/:workspaceId', requireAuth, updateWorkspace);
router.patch('/:workspaceId/archive', requireAuth, archiveWorkspace);
router.patch('/:workspaceId/activate', requireAuth, activateWorkspace);

router.post('/:workspaceId/sessions', requireAuth, addSession);
router.get('/:workspaceId/sessions', requireAuth, getSessions);

router.get('/:workspaceId/sessions/:sessionId', requireAuth, getSession);
router.patch('/:workspaceId/sessions/:sessionId', requireAuth, updateSession);

export default router;