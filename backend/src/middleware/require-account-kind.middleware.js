import { ApiError } from '../utils/ApiError.js';

export function requireAccountKind(allowedKinds) {
  const kinds = Array.isArray(allowedKinds) ? allowedKinds : [allowedKinds];
  const normalizedAllowedKinds = kinds
    .map((kind) => String(kind).trim().toLowerCase())
    .filter(Boolean);

  return (req, res, next) => {
    try {
      const currentKind = String(req.auth?.account?.account_kind ?? '').trim().toLowerCase();

      if (!currentKind) {
        throw new ApiError(401, 'Authentication required');
      }

      if (!normalizedAllowedKinds.includes(currentKind)) {
        throw new ApiError(403, 'Your account kind is not allowed to access this resource');
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}