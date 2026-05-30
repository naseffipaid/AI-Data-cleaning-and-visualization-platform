import { pool } from '../../db/pool.js';
import { LOGIN_LOCK_MINUTES, LOGIN_LOCK_THRESHOLD } from '../../config/constants.js';

export async function findAccountByEmail(email, db = pool) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        account_kind,
        status,
        full_name,
        email,
        password_hash,
        google_sub,
        failed_login_count,
        last_failed_at,
        locked_until,
        last_login_at,
        last_seen_ip,
        last_seen_user_agent,
        email_verified_at,
        deleted_at,
        created_at,
        updated_at
      FROM accounts
      WHERE email = $1
      LIMIT 1
    `,
    [email]
  );

  return rows[0] ?? null;
}

export async function findAccountById(accountId, db = pool) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        account_kind,
        status,
        full_name,
        email,
        phone_number,
        email_verified_at,
        password_changed_at,
        google_sub,
        last_login_at,
        last_seen_ip,
        last_seen_user_agent,
        deleted_at,
        created_at,
        updated_at
      FROM accounts
      WHERE id = $1
      LIMIT 1
    `,
    [accountId]
  );

  return rows[0] ?? null;
}

export async function findAccountByGoogleSub(googleSub, db = pool) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        account_kind,
        status,
        full_name,
        email,
        password_hash,
        google_sub,
        email_verified_at,
        last_login_at,
        last_seen_ip,
        last_seen_user_agent,
        deleted_at,
        created_at,
        updated_at
      FROM accounts
      WHERE google_sub = $1
      LIMIT 1
    `,
    [googleSub]
  );

  return rows[0] ?? null;
}

export async function createAccount(client, payload) {
  const {
    accountKind = 'customer',
    status = 'active',
    fullName = null,
    email,
    passwordHash = null,
    googleSub = null,
    emailVerifiedAt = null,
  } = payload;

  const { rows } = await client.query(
    `
      INSERT INTO accounts (
        account_kind,
        status,
        full_name,
        email,
        password_hash,
        google_sub,
        email_verified_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING
        id,
        account_kind,
        status,
        full_name,
        email,
        password_hash,
        google_sub,
        phone_number,
        email_verified_at,
        password_changed_at,
        failed_login_count,
        last_failed_at,
        locked_until,
        last_login_at,
        last_seen_ip,
        last_seen_user_agent,
        created_at,
        updated_at
    `,
    [accountKind, status, fullName, email, passwordHash, googleSub, emailVerifiedAt]
  );

  return rows[0];
}

export async function createAccountIdentity(client, payload) {
  const {
    accountId,
    provider,
    providerSubject,
    providerEmail = null,
    verifiedAt = null,
  } = payload;

  const { rows } = await client.query(
    `
      INSERT INTO account_identities (
        account_id,
        provider,
        provider_subject,
        provider_email,
        verified_at
      )
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (provider, provider_subject)
      DO UPDATE SET
        account_id = EXCLUDED.account_id,
        provider_email = EXCLUDED.provider_email,
        verified_at = EXCLUDED.verified_at,
        updated_at = now()
      RETURNING
        id,
        account_id,
        provider,
        provider_subject,
        provider_email,
        verified_at,
        created_at,
        updated_at
    `,
    [accountId, provider, providerSubject, providerEmail, verifiedAt]
  );

  return rows[0];
}

export async function markAccountEmailVerified(client, accountId) {
  const { rows } = await client.query(
    `
      UPDATE accounts
      SET
        email_verified_at = COALESCE(email_verified_at, now()),
        status = CASE WHEN status = 'pending' THEN 'active' ELSE status END,
        updated_at = now()
      WHERE id = $1
      RETURNING
        id,
        account_kind,
        status,
        full_name,
        email,
        password_hash,
        google_sub,
        email_verified_at,
        created_at,
        updated_at
    `,
    [accountId]
  );

  return rows[0] ?? null;
}

export async function markAccountIdentityVerified(client, accountId, provider) {
  const { rows } = await client.query(
    `
      UPDATE account_identities
      SET
        verified_at = COALESCE(verified_at, now()),
        updated_at = now()
      WHERE account_id = $1
        AND provider = $2
      RETURNING
        id,
        account_id,
        provider,
        provider_subject,
        provider_email,
        verified_at,
        updated_at
    `,
    [accountId, provider]
  );

  return rows[0] ?? null;
}

export async function linkGoogleSub(client, accountId, googleSub) {
  const { rows } = await client.query(
    `
      UPDATE accounts
      SET
        google_sub = $2,
        email_verified_at = COALESCE(email_verified_at, now()),
        status = CASE WHEN status = 'pending' THEN 'active' ELSE status END,
        updated_at = now()
      WHERE id = $1
      RETURNING
        id,
        account_kind,
        status,
        full_name,
        email,
        password_hash,
        google_sub,
        email_verified_at,
        last_login_at,
        last_seen_ip,
        last_seen_user_agent,
        updated_at
    `,
    [accountId, googleSub]
  );

  return rows[0] ?? null;
}

export async function logLoginEvent(client, payload) {
  const {
    accountId,
    provider = 'email',
    success = true,
    ipAddress = null,
    userAgent = null,
    metadata = {},
  } = payload;

  const { rows } = await client.query(
    `
      INSERT INTO login_events (
        account_id,
        provider,
        success,
        ip_address,
        user_agent,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING
        id,
        account_id,
        provider,
        success,
        ip_address,
        user_agent,
        occurred_at,
        metadata
    `,
    [accountId, provider, success, ipAddress, userAgent, metadata]
  );

  return rows[0];
}

export async function recordSuccessfulAuth(client, payload) {
  const { accountId, ipAddress = null, userAgent = null } = payload;

  const { rows } = await client.query(
    `
      UPDATE accounts
      SET
        failed_login_count = 0,
        last_failed_at = NULL,
        locked_until = NULL,
        last_login_at = now(),
        last_seen_ip = $2,
        last_seen_user_agent = $3,
        updated_at = now()
      WHERE id = $1
      RETURNING
        id,
        account_kind,
        status,
        full_name,
        email,
        password_hash,
        google_sub,
        email_verified_at,
        last_login_at,
        last_seen_ip,
        last_seen_user_agent,
        updated_at
    `,
    [accountId, ipAddress, userAgent]
  );

  return rows[0] ?? null;
}

export async function resetLoginFailures(client, payload) {
  const { accountId, ipAddress = null, userAgent = null } = payload;

  const { rows } = await client.query(
    `
      UPDATE accounts
      SET
        failed_login_count = 0,
        last_failed_at = NULL,
        locked_until = NULL,
        last_login_at = now(),
        last_seen_ip = $2,
        last_seen_user_agent = $3,
        updated_at = now()
      WHERE id = $1
      RETURNING
        id,
        failed_login_count,
        last_login_at,
        last_seen_ip,
        last_seen_user_agent,
        updated_at
    `,
    [accountId, ipAddress, userAgent]
  );

  return rows[0] ?? null;
}

export async function incrementFailedLogin(client, accountId) {
  const { rows } = await client.query(
    `
      UPDATE accounts
      SET
        failed_login_count = failed_login_count + 1,
        last_failed_at = now(),
        locked_until = CASE
          WHEN failed_login_count + 1 >= $2
            THEN now() + ($3 || ' minutes')::interval
          ELSE locked_until
        END,
        updated_at = now()
      WHERE id = $1
      RETURNING
        id,
        failed_login_count,
        last_failed_at,
        locked_until
    `,
    [accountId, LOGIN_LOCK_THRESHOLD, LOGIN_LOCK_MINUTES]
  );

  return rows[0] ?? null;
}

export async function assignRoleToAccount(accountId, roleId, assignedBy = null) {
  const query = `
    INSERT INTO account_roles (account_id, role_id, assigned_by)
    VALUES ($1, $2, $3)
    ON CONFLICT DO NOTHING
    RETURNING *;
  `;

  const result = await pool.query(query, [
    accountId,
    roleId,
    assignedBy,
  ]);

  return result.rows[0];
}