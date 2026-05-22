import { pool } from '../../db/pool.js';
import { ApiError } from '../../utils/ApiError.js';
import { hashPassword } from '../../utils/password.js';
import { ACCOUNT_STATUS, AUTH_PROVIDER } from '../../config/constants.js';
import {
  validateCreateManagedAccountPayload,
  validateAssignRolesPayload,
} from './admin-accounts.validation.js';
import {
  assignRoleToAccount,
  createAccount,
  createAccountIdentity,
  findAccountByEmail,
  findRoleByKey,
  getManagedAccountById,
  getRolesByAccountId,
  logAdminAction,
} from './admin-accounts.repository.js';

function sanitizeAccount(account) {
  if (!account) {
    return null;
  }

  const { password_hash, ...safeAccount } = account;
  return safeAccount;
}

async function resolveRoles(client, roleKeys) {
  const resolvedRoles = [];

  for (const roleKey of roleKeys) {
    const role = await findRoleByKey(client, roleKey);

    if (!role) {
      throw new ApiError(404, `Role not found: ${roleKey}`);
    }

    resolvedRoles.push(role);
  }

  return resolvedRoles;
}

export async function createManagedAccount({ body, actorAccountId, ipAddress, userAgent }) {
  const { fullName, email, password, accountKind, roleKeys } =
    validateCreateManagedAccountPayload(body);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await findAccountByEmail(email, client);
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(password);

    const account = await createAccount(client, {
      accountKind,
      status: ACCOUNT_STATUS.ACTIVE,
      fullName,
      email,
      passwordHash,
      emailVerifiedAt: null,
    });

    await createAccountIdentity(client, {
      accountId: account.id,
      provider: AUTH_PROVIDER.EMAIL,
      providerSubject: `local:${account.id}`,
      providerEmail: email,
      verifiedAt: null,
    });

    const assignedRoles = [];
    if (roleKeys.length > 0) {
      const roles = await resolveRoles(client, roleKeys);

      for (const role of roles) {
        const assigned = await assignRoleToAccount(client, {
          accountId: account.id,
          roleId: role.id,
          assignedBy: actorAccountId,
        });

        if (assigned) {
          assignedRoles.push(role);
        }
      }
    }

    await logAdminAction(client, {
      actorAccountId,
      targetAccountId: account.id,
      actionName: 'create_managed_account',
      actionDetails: {
        accountKind,
        roleKeys,
      },
      ipAddress,
    });

    await client.query('COMMIT');

    return {
      account: sanitizeAccount(account),
      roles: assignedRoles,
    };
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback errors
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function assignRolesToAccount({ accountId, body, actorAccountId, ipAddress }) {
  const { roleKeys } = validateAssignRolesPayload(body);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const account = await getManagedAccountById(accountId, client);

    if (!account) {
      throw new ApiError(404, 'Account not found');
    }

    if (account.account_kind === 'customer') {
      throw new ApiError(400, 'Customer accounts must not receive RBAC roles');
    }

    const roles = await resolveRoles(client, roleKeys);

    for (const role of roles) {
      await assignRoleToAccount(client, {
        accountId: account.id,
        roleId: role.id,
        assignedBy: actorAccountId,
      });
    }

    await logAdminAction(client, {
      actorAccountId,
      targetAccountId: account.id,
      actionName: 'assign_roles_to_account',
      actionDetails: { roleKeys },
      ipAddress,
    });

    const currentRoles = await getRolesByAccountId(account.id, client);

    await client.query('COMMIT');

    return {
      account: sanitizeAccount(account),
      roles: currentRoles,
    };
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback errors
    }

    throw error;
  } finally {
    client.release();
  }
}