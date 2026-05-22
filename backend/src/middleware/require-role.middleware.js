import { ApiError } from '../utils/ApiError.js';
import { getRolesByAccountId } from '../modules/rbac/rbac.repository.js';

export function requireRole(allowedRoleKeys) {
  const keys = Array.isArray(allowedRoleKeys) ? allowedRoleKeys : [allowedRoleKeys];
  const normalizedAllowedRoleKeys = keys
    .map((key) => String(key).trim().toLowerCase())
    .filter(Boolean);

  return async (req, res, next) => {
    try {
      if (!req.auth?.account?.id) {
        throw new ApiError(401, 'Authentication required');
      }

      const roles = await getRolesByAccountId(req.auth.account.id);
      const hasAllowedRole = roles.some((role) =>
        normalizedAllowedRoleKeys.includes(String(role.role_key).toLowerCase())
      );

      if (!hasAllowedRole) {
        throw new ApiError(403, 'You do not have permission to access this resource');
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}