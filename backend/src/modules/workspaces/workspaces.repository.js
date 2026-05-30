import { pool } from '../../db/pool.js';

export async function createWorkspace(client, payload) {
  const {
    ownerAccountId,
    workspaceName,
    description = null,
    isActive = true,
    metadata = {},
  } = payload;

  const { rows } = await client.query(
    `
      INSERT INTO workspaces (
        owner_account_id,
        workspace_name,
        is_active,
        metadata
      )
      VALUES ($1, $2, $3, $4)
      RETURNING
        id,
        owner_account_id,
        workspace_name,
        is_active,
        created_at,
        updated_at,
        metadata
    `,
    [ownerAccountId, workspaceName, isActive, {
      ...metadata,
      description,
    }]
  );

  return rows[0];
}

export async function listWorkspacesByOwner(ownerAccountId, db = pool) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        owner_account_id,
        workspace_name,
        is_active,
        created_at,
        updated_at,
        metadata
      FROM workspaces
      WHERE owner_account_id = $1
      ORDER BY created_at DESC
    `,
    [ownerAccountId]
  );

  return rows;
}

export async function findWorkspaceByIdAndOwner(
  workspaceId,
  ownerAccountId,
  db = pool
) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        owner_account_id,
        workspace_name,
        is_active,
        created_at,
        updated_at,
        metadata
      FROM workspaces
      WHERE id = $1
        AND owner_account_id = $2
      LIMIT 1
    `,
    [workspaceId, ownerAccountId]
  );

  return rows[0] ?? null;
}

export async function updateWorkspace(client, payload) {
  const { workspaceId, ownerAccountId, workspaceName } = payload;

  const { rows } = await client.query(
    `
      UPDATE workspaces
      SET
        workspace_name = $3,
        updated_at = now()
      WHERE id = $1
        AND owner_account_id = $2
      RETURNING
        id,
        owner_account_id,
        workspace_name,
        is_active,
        created_at,
        updated_at,
        metadata
    `,
    [workspaceId, ownerAccountId, workspaceName]
  );

  return rows[0] ?? null;
}

export async function setWorkspaceActiveState(client, payload) {
  const { workspaceId, ownerAccountId, isActive } = payload;

  const { rows } = await client.query(
    `
      UPDATE workspaces
      SET
        is_active = $3,
        updated_at = now()
      WHERE id = $1
        AND owner_account_id = $2
      RETURNING
        id,
        owner_account_id,
        workspace_name,
        is_active,
        created_at,
        updated_at,
        metadata
    `,
    [workspaceId, ownerAccountId, isActive]
  );

  return rows[0] ?? null;
}

export async function createSession(client, payload) {
  const {
    workspaceId,
    ownerAccountId,
    sessionTitle = 'Starter Session',
    status = 'active',
    metadata = {},
  } = payload;

  const { rows } = await client.query(
    `
      INSERT INTO sessions (
        workspace_id,
        owner_account_id,
        session_title,
        status,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id,
        workspace_id,
        owner_account_id,
        session_title,
        status,
        started_at,
        last_activity_at,
        created_at,
        updated_at,
        metadata
    `,
    [workspaceId, ownerAccountId, sessionTitle, status, metadata]
  );

  return rows[0];
}

export async function listSessionsByWorkspace(
  workspaceId,
  ownerAccountId,
  db = pool
) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        workspace_id,
        owner_account_id,
        session_title,
        status,
        started_at,
        last_activity_at,
        created_at,
        updated_at,
        metadata
      FROM sessions
      WHERE workspace_id = $1
        AND owner_account_id = $2
      ORDER BY last_activity_at DESC, created_at DESC
    `,
    [workspaceId, ownerAccountId]
  );

  return rows;
}

export async function findSessionByIdAndWorkspace(
  sessionId,
  workspaceId,
  ownerAccountId,
  db = pool
) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        workspace_id,
        owner_account_id,
        session_title,
        status,
        started_at,
        last_activity_at,
        created_at,
        updated_at,
        metadata
      FROM sessions
      WHERE id = $1
        AND workspace_id = $2
        AND owner_account_id = $3
      LIMIT 1
    `,
    [sessionId, workspaceId, ownerAccountId]
  );

  return rows[0] ?? null;
}

export async function updateSession(client, payload) {
  const {
    sessionId,
    workspaceId,
    ownerAccountId,
    sessionTitle,
  } = payload;

  const { rows } = await client.query(
    `
      UPDATE sessions
      SET
        session_title = $4,
        updated_at = now()
      WHERE id = $1
        AND workspace_id = $2
        AND owner_account_id = $3
      RETURNING
        id,
        workspace_id,
        owner_account_id,
        session_title,
        status,
        started_at,
        last_activity_at,
        created_at,
        updated_at,
        metadata
    `,
    [sessionId, workspaceId, ownerAccountId, sessionTitle]
  );

  return rows[0] ?? null;
}