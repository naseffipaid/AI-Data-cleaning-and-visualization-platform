import { pool } from '../../db/pool.js';

export async function getAccountById(accountId, db = pool) {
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