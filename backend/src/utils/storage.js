import crypto from 'node:crypto';
import path from 'node:path';

function sanitizeFileName(fileName) {
  const baseName = path.basename(fileName || 'file');
  return baseName
    .replace(/[^\w.\-()+\s]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 180);
}

export function buildStorageKey({
  accountId,
  workspaceId,
  sessionId = null,
  category = 'uploaded-files',
  originalFilename,
}) {
  const now = new Date();
  const datePrefix = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
  ].join('/');

  const sessionPart = sessionId ? `sessions/${sessionId}` : 'sessions/no-session';
  const uniquePart = crypto.randomUUID();
  const safeName = sanitizeFileName(originalFilename);

  return `users/${accountId}/workspaces/${workspaceId}/${sessionPart}/${category}/${datePrefix}/${uniquePart}-${safeName}`;
}