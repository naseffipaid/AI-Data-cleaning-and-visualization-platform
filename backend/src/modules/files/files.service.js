import crypto from 'node:crypto';
import { pool } from '../../db/pool.js';
import { ApiError } from '../../utils/ApiError.js';
import { env } from '../../config/env.js';
import { buildStorageKey } from '../../utils/storage.js';
import { createDownloadUrl, deleteObject, uploadObject } from '../../service/storage/storage.service.js';
import { createS3DownloadUrl } from '../../service/storage/s3-storage.service.js';
import { resolveLocalPath } from '../../service/storage/local-storage.service.js';
import {
  findSessionByIdAndWorkspace,
  findWorkspaceByIdAndOwner,
} from '../workspaces/workspaces.repository.js';
import {
  attachFileToSession,
  findWorkspaceFileById,
  insertUploadedFile,
  listWorkspaceFiles,
} from './files.repository.js';

const EXTENSION_TO_FORMAT = new Map([
  ['.csv', 'csv'],
  ['.xlsx', 'xlsx'],
  ['.xls', 'xls'],
  ['.pdf', 'pdf'],
  ['.json', 'json'],
  ['.txt', 'txt'],
  ['.parquet', 'parquet'],
  ['.docx', 'docx'],

  ['.png', 'image'],
  ['.jpg', 'image'],
  ['.jpeg', 'image'],
  ['.gif', 'image'],
  ['.webp', 'image'],
  ['.bmp', 'image'],
  ['.tif', 'image'],
  ['.tiff', 'image'],
  ['.svg', 'image'],
  ['.heic', 'image'],
  ['.heif', 'image'],

  ['.mp3', 'mp3'],
  ['.wav', 'wav'],
  ['.m4a', 'm4a'],
  ['.aac', 'aac'],
  ['.ogg', 'ogg'],
  ['.flac', 'flac'],
  ['.webm', 'webm'],
  ['.opus', 'opus'],
]);

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeFilename(filename) {
  const base = filename ? filename.split(/[\\/]/).pop() : 'file';
  return base.replace(/[^\w.\-()+\s]/g, '_').replace(/\s+/g, '_');
}

export function detectFileFormat(filename, mimeType) {
  const normalizedName = normalizeString(filename);
  const normalizedMime = normalizeString(mimeType).toLowerCase();
  const extension = normalizedName ? normalizedName.slice(normalizedName.lastIndexOf('.')).toLowerCase() : '';

  if (EXTENSION_TO_FORMAT.has(extension)) {
    return EXTENSION_TO_FORMAT.get(extension);
  }

  if (normalizedMime.startsWith('image/')) {
    return 'image';
  }

  if (normalizedMime.startsWith('audio/')) {
    return 'audio';
  }

  if (normalizedMime === 'text/csv') {
    return 'csv';
  }

  if (
    normalizedMime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) {
    return 'xlsx';
  }

  if (normalizedMime === 'application/vnd.ms-excel') {
    return 'xls';
  }

  if (normalizedMime === 'application/pdf') {
    return 'pdf';
  }

  if (normalizedMime === 'application/json') {
    return 'json';
  }

  if (normalizedMime === 'text/plain') {
    return 'txt';
  }

  if (normalizedMime.includes('parquet')) {
    return 'parquet';
  }

  if (
    normalizedMime ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }

  throw new ApiError(400, `Unsupported file format for file "${normalizedName}".`);
}

function runInTransaction(handler) {
  return pool.connect().then(async (client) => {
    try {
      await client.query('BEGIN');
      const result = await handler(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // ignore rollback issues
      }

      throw error;
    } finally {
      client.release();
    }
  });
}

export async function resolveUploadContext({ accountId, workspaceId, sessionId = null }) {
  const workspace = await findWorkspaceByIdAndOwner(workspaceId, accountId);

  if (!workspace) {
    throw new ApiError(404, 'Workspace not found');
  }

  let session = null;

  if (sessionId) {
    session = await findSessionByIdAndWorkspace(sessionId, workspaceId, accountId);

    if (!session) {
      throw new ApiError(404, 'Session not found');
    }
  }

  return {
    workspace,
    session,
  };
}

export async function uploadWorkspaceFile({
  accountId,
  workspaceId,
  sessionId = null,
  fileStream,
  originalFilename,
  mimeType,
  ipAddress,
  userAgent,
}) {
  const { workspace, session } = await resolveUploadContext({
    accountId,
    workspaceId,
    sessionId,
  });

  if (!fileStream) {
    throw new ApiError(400, 'file is required');
  }

  if (!originalFilename) {
    throw new ApiError(400, 'Original filename is required');
  }

  const detectedMimeType = normalizeString(mimeType) || 'application/octet-stream';
  const fileFormat = detectFileFormat(originalFilename, detectedMimeType);
  const safeFilename = sanitizeFilename(originalFilename);

  const storageKey = buildStorageKey({
    accountId,
    workspaceId: workspace.id,
    sessionId: session?.id ?? null,
    category: 'uploaded-files',
    originalFilename: safeFilename,
  });

  const hash = crypto.createHash('sha256');
  let fileSizeBytes = 0;

  fileStream.on('data', (chunk) => {
    fileSizeBytes += chunk.length;
    hash.update(chunk);
  });

  try {
    const storageResult = await uploadObject({
      key: storageKey,
      body: fileStream,
      contentType: detectedMimeType,
      metadata: {
        account_id: String(accountId),
        workspace_id: String(workspace.id),
        session_id: String(session?.id ?? ''),
        file_format: String(fileFormat),
      },
    });

    const sha256 = hash.digest('hex');

    const uploadedFile = await runInTransaction(async (client) => {
      const insertedFile = await insertUploadedFile(client, {
        workspaceId: workspace.id,
        sessionId: session?.id ?? null,
        uploadedByAccountId: accountId,
        originalFilename: safeFilename,
        fileFormat,
        mimeType: detectedMimeType,
        fileSizeBytes,
        storageProvider: storageResult.storageProvider,
        storageBucket: storageResult.storageBucket,
        storageKey,
        sha256,
        parseStatus: 'uploaded',
        metadata: {
          source: 'api',
          uploaded_by_account_id: accountId,
          workspace_id: workspace.id,
          session_id: session?.id ?? null,
          ip_address: ipAddress ?? null,
          user_agent: userAgent ?? null,
          original_filename: originalFilename,
          stored_filename: safeFilename,
          detected_file_format: fileFormat,
          storage_provider: storageResult.storageProvider,
        },
      });

      if (session) {
        await attachFileToSession(client, {
          sessionId: session.id,
          uploadedFileId: insertedFile.id,
        });
      }

      return insertedFile;
    });

    return {
      uploadedFile,
      storage: {
        provider: storageResult.storageProvider,
        bucket: storageResult.storageBucket,
        key: storageKey,
      },
    };
  } catch (error) {
    await deleteObject({ key: storageKey }).catch(() => {});
    throw error;
  }
}

export async function listFilesForWorkspace({
  accountId,
  workspaceId,
  sessionId = null,
  limit = 25,
  offset = 0,
}) {
  await resolveUploadContext({ accountId, workspaceId, sessionId });

  return listWorkspaceFiles(pool, {
    workspaceId,
    accountId,
    sessionId,
    limit,
    offset,
  });
}

export async function getFileForWorkspace({
  accountId,
  workspaceId,
  fileId,
}) {
  await resolveUploadContext({ accountId, workspaceId });

  const file = await findWorkspaceFileById(pool, {
    fileId,
    workspaceId,
    accountId,
  });

  if (!file) {
    throw new ApiError(404, 'File not found');
  }

  return file;
}

export async function getDownloadInfoForWorkspace({
  accountId,
  workspaceId,
  fileId,
  expiresIn = 900,
}) {
  const file = await getFileForWorkspace({
    accountId,
    workspaceId,
    fileId,
  });

  if (file.storage_provider === 'local') {
    return {
      file,
      downloadUrl: `/api/v1/workspaces/${workspaceId}/files/${fileId}/download`,
    };
  }

  const downloadUrl = await createS3DownloadUrl({
    key: file.storage_key,
    expiresIn,
  });

  return {
    file,
    downloadUrl,
    expiresIn,
  };
}

export async function getLocalDownloadPathForWorkspace({
  accountId,
  workspaceId,
  fileId,
}) {
  const file = await getFileForWorkspace({
    accountId,
    workspaceId,
    fileId,
  });

  if (file.storage_provider !== 'local') {
    return null;
  }

  return resolveLocalPath(file.storage_key);
}