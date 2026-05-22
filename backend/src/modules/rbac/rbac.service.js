import {
  getPermissionsByAccountId,
  getRolesByAccountId,
} from './rbac.repository.js';

export async function getAccessSummary(accountId) {
  const [roles, permissions] = await Promise.all([
    getRolesByAccountId(accountId),
    getPermissionsByAccountId(accountId),
  ]);

  return {
    roles,
    permissions,
  };
}