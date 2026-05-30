import { pool } from '../../db/pool.js';
import { VERIFICATION_PURPOSE } from '../../config/constants.js';

export async function createChallenge(db, payload) {
  const {
    accountId,
    purpose,
    destination,
    codeHash = null,
    tokenHash = null,
    expiresAt,
    status = 'pending',
    metadata = {},
  } = payload;

  const { rows } = await db.query(
    `
      INSERT INTO auth_challenges (
        account_id,
        purpose,
        destination,
        code_hash,
        token_hash,
        status,
        expires_at,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING
        id,
        account_id,
        purpose,
        destination,
        status,
        expires_at,
        created_at,
        updated_at,
        metadata
    `,
    [accountId, purpose, destination, codeHash, tokenHash, status, expiresAt, metadata]
  );

  return rows[0];
}

export async function findPendingChallengeByTokenHash(tokenHash, db = pool) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        account_id,
        purpose,
        destination,
        code_hash,
        token_hash,
        status,
        expires_at,
        verified_at,
        created_at,
        updated_at,
        metadata
      FROM auth_challenges
      WHERE token_hash = $1
        AND status = 'pending'
        AND expires_at > now()
      LIMIT 1
    `,
    [tokenHash]
  );

  return rows[0] ?? null;
}

export async function findPendingChallengeByCodeHash(codeHash, destination, db = pool) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        account_id,
        purpose,
        destination,
        code_hash,
        token_hash,
        status,
        expires_at,
        verified_at,
        created_at,
        updated_at,
        metadata
      FROM auth_challenges
      WHERE code_hash = $1
        AND destination = $2
        AND status = 'pending'
        AND expires_at > now()
      LIMIT 1
    `,
    [codeHash, destination]
  );

  return rows[0] ?? null;
}

export async function revokePendingChallengesForAccount(
  client,
  accountId,
  purpose = VERIFICATION_PURPOSE.EMAIL_VERIFICATION
) {
  const { rows } = await client.query(
    `
      UPDATE auth_challenges
      SET
        status = 'revoked',
        updated_at = now()
      WHERE account_id = $1
        AND purpose = $2
        AND status = 'pending'
      RETURNING id
    `,
    [accountId, purpose]
  );

  return rows;
}

export async function markChallengeVerified(client, challengeId) {
  const { rows } = await client.query(
    `
      UPDATE auth_challenges
      SET
        status = 'verified',
        verified_at = now(),
        updated_at = now()
      WHERE id = $1
      RETURNING
        id,
        account_id,
        purpose,
        destination,
        status,
        expires_at,
        verified_at,
        updated_at
    `,
    [challengeId]
  );

  return rows[0] ?? null;
}