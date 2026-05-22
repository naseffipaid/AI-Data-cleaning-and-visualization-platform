import { pool } from '../../db/pool.js';
import {
  createAccount,
  createAccountIdentity,
  assignRoleToAccount,
  findAccountByEmail,
} from '../auth/auth.repository.js';
import { findRoleByKey, getRolesByAccountId } from '../rbac/rbac.repository.js';

export async function logAdminAction(client, payload) {
  const {
    actorAccountId,
    targetAccountId = null,
    actionName,
    actionDetails = {},
    ipAddress = null,
  } = payload;

  const { rows } = await client.query(
    `
      INSERT INTO admin_actions (
        actor_account_id,
        target_account_id,
        action_name,
        action_details,
        ip_address
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id,
        actor_account_id,
        target_account_id,
        action_name,
        action_details,
        ip_address,
        occurred_at
    `,
    [actorAccountId, targetAccountId, actionName, actionDetails, ipAddress]
  );

  return rows[0];
}

export async function getManagedAccountById(accountId, db = pool) {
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
        last_login_at,
        created_at,
        updated_at,
        deleted_at
      FROM accounts
      WHERE id = $1
      LIMIT 1
    `,
    [accountId]
  );

  return rows[0] ?? null;
}

export {
  createAccount,
  createAccountIdentity,
  assignRoleToAccount,
  findAccountByEmail,
  findRoleByKey,
  getRolesByAccountId,
};