import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  downloadFile,
  getDownloadUrl,
  getFile,
  listFiles,
  uploadFile,
} from './files.controller.js';

const router = Router();

router.post('/workspaces/:workspaceId/files', requireAuth, uploadFile);
router.get('/workspaces/:workspaceId/files', requireAuth, listFiles);
router.get('/workspaces/:workspaceId/files/:fileId', requireAuth, getFile);
router.get('/workspaces/:workspaceId/files/:fileId/download-url', requireAuth, getDownloadUrl);
router.get('/workspaces/:workspaceId/files/:fileId/download', requireAuth, downloadFile);

export default router;