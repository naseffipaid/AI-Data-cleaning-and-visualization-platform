import { pool } from '../../db/pool.js';

export async function findRoleByKey(db, roleKey) {
  const { rows } = await db.query(
    `
      SELECT
        id,
        role_key,
        display_name
      FROM roles
      WHERE role_key = $1
      LIMIT 1
    `,
    [roleKey]
  );

  return rows[0] ?? null;
}

export async function getRolesByAccountId(accountId, db = pool) {
  const { rows } = await db.query(
    `
      SELECT
        r.id,
        r.role_key,
        r.display_name,
        ar.assigned_at
      FROM account_roles ar
      INNER JOIN roles r ON r.id = ar.role_id
      WHERE ar.account_id = $1
      ORDER BY r.id ASC
    `,
    [accountId]
  );

  return rows;
}

export async function getPermissionsByAccountId(accountId, db = pool) {
  const { rows } = await db.query(
    `
      SELECT DISTINCT
        p.id,
        p.permission_key,
        p.display_name,
        p.description
      FROM account_roles ar
      INNER JOIN role_permissions rp ON rp.role_id = ar.role_id
      INNER JOIN permissions p ON p.id = rp.permission_id
      WHERE ar.account_id = $1
      ORDER BY p.id ASC
    `,
    [accountId]
  );

  return rows;
}