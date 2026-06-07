import { pool } from '../../db/pool.js';

export async function insertUploadedFile(client, payload) {
  const {
    workspaceId,
    sessionId = null,
    uploadedByAccountId,
    originalFilename,
    fileFormat,
    mimeType = null,
    fileSizeBytes,
    storageProvider,
    storageBucket,
    storageKey,
    sha256 = null,
    parseStatus = 'uploaded',
    metadata = {},
  } = payload;

  const { rows } = await client.query(
    `
      INSERT INTO uploaded_files (
        workspace_id,
        session_id,
        uploaded_by_account_id,
        original_filename,
        file_format,
        mime_type,
        file_size_bytes,
        storage_provider,
        storage_bucket,
        storage_key,
        sha256,
        parse_status,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING
        id,
        workspace_id,
        session_id,
        uploaded_by_account_id,
        original_filename,
        file_format,
        mime_type,
        file_size_bytes,
        storage_provider,
        storage_bucket,
        storage_key,
        sha256,
        parse_status,
        uploaded_at,
        created_at,
        updated_at,
        metadata
    `,
    [
      workspaceId,
      sessionId,
      uploadedByAccountId,
      originalFilename,
      fileFormat,
      mimeType,
      fileSizeBytes,
      storageProvider,
      storageBucket,
      storageKey,
      sha256,
      parseStatus,
      metadata,
    ]
  );

  return rows[0];
}

export async function attachFileToSession(client, payload) {
  const { sessionId, uploadedFileId } = payload;

  const { rows } = await client.query(
    `
      INSERT INTO session_files (
        session_id,
        uploaded_file_id
      )
      VALUES ($1, $2)
      ON CONFLICT (session_id, uploaded_file_id) DO NOTHING
      RETURNING
        session_id,
        uploaded_file_id,
        attached_at
    `,
    [sessionId, uploadedFileId]
  );

  return rows[0] ?? null;
}

export async function listWorkspaceFiles(db = pool, payload) {
  const {
    workspaceId,
    accountId,
    sessionId = null,
    limit = 25,
    offset = 0,
  } = payload;

  const countResult = await db.query(
    `
      SELECT COUNT(*)::int AS total
      FROM uploaded_files uf
      WHERE uf.workspace_id = $1
        AND uf.uploaded_by_account_id = $2
        AND ($3::uuid IS NULL OR uf.session_id = $3::uuid)
    `,
    [workspaceId, accountId, sessionId]
  );

  const { rows } = await db.query(
    `
      SELECT
        uf.id,
        uf.workspace_id,
        uf.session_id,
        s.session_title,
        uf.uploaded_by_account_id,
        uf.original_filename,
        uf.file_format,
        uf.mime_type,
        uf.file_size_bytes,
        uf.storage_provider,
        uf.storage_bucket,
        uf.storage_key,
        uf.sha256,
        uf.parse_status,
        uf.uploaded_at,
        uf.created_at,
        uf.updated_at,
        uf.metadata
      FROM uploaded_files uf
      LEFT JOIN sessions s ON s.id = uf.session_id
      WHERE uf.workspace_id = $1
        AND uf.uploaded_by_account_id = $2
        AND ($3::uuid IS NULL OR uf.session_id = $3::uuid)
      ORDER BY uf.uploaded_at DESC
      LIMIT $4
      OFFSET $5
    `,
    [workspaceId, accountId, sessionId, limit, offset]
  );

  return {
    items: rows,
    total: Number(countResult.rows[0]?.total ?? 0),
    limit,
    offset,
  };
}

export async function findWorkspaceFileById(db = pool, payload) {
  const { fileId, workspaceId, accountId } = payload;

  const { rows } = await db.query(
    `
      SELECT
        uf.id,
        uf.workspace_id,
        uf.session_id,
        s.session_title,
        uf.uploaded_by_account_id,
        uf.original_filename,
        uf.file_format,
        uf.mime_type,
        uf.file_size_bytes,
        uf.storage_provider,
        uf.storage_bucket,
        uf.storage_key,
        uf.sha256,
        uf.parse_status,
        uf.uploaded_at,
        uf.created_at,
        uf.updated_at,
        uf.metadata
      FROM uploaded_files uf
      LEFT JOIN sessions s ON s.id = uf.session_id
      WHERE uf.id = $1
        AND uf.workspace_id = $2
        AND uf.uploaded_by_account_id = $3
      LIMIT 1
    `,
    [fileId, workspaceId, accountId]
  );

  return rows[0] ?? null;
}