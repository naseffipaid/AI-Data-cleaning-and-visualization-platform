import { ApiError } from '../../utils/ApiError.js';
import { MANAGED_ACCOUNT_KINDS } from '../../config/constants.js';

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeRoleKeys(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return [...new Set(
    value
      .map((item) => normalizeString(item).toLowerCase())
      .filter(Boolean)
  )];
}

export function validateCreateManagedAccountPayload(body = {}) {
  const fullName = normalizeString(body.fullName ?? body.full_name);
  const email = normalizeString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const accountKind = normalizeString(body.accountKind ?? body.account_kind).toLowerCase();
  const roleKeys = normalizeRoleKeys(body.roleKeys ?? body.role_keys);

  if (!fullName) {
    throw new ApiError(400, 'fullName is required');
  }

  if (!email) {
    throw new ApiError(400, 'Email is required');
  }

  if (!isEmail(email)) {
    throw new ApiError(400, 'Email format is invalid');
  }

  if (!password) {
    throw new ApiError(400, 'Password is required');
  }

  if (password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }

  if (!MANAGED_ACCOUNT_KINDS.includes(accountKind)) {
    throw new ApiError(
      400,
      `accountKind must be one of: ${MANAGED_ACCOUNT_KINDS.join(', ')}`
    );
  }

  return {
    fullName,
    email,
    password,
    accountKind,
    roleKeys,
  };
}

export function validateAssignRolesPayload(body = {}) {
  const roleKeys = normalizeRoleKeys(body.roleKeys ?? body.role_keys);

  if (roleKeys.length === 0) {
    throw new ApiError(400, 'roleKeys must be a non-empty array');
  }

  return { roleKeys };
}