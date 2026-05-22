import { verifyAccessToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import { getAccountById } from '../modules/accounts/accounts.repository.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
      throw new ApiError(401, 'Missing Bearer token');
    }

    const token = header.slice(7).trim();
    const payload = verifyAccessToken(token);

    const account = await getAccountById(payload.sub);

    if (!account) {
      throw new ApiError(401, 'Account not found');
    }

    if (account.status === 'deleted' || account.deleted_at) {
      throw new ApiError(403, 'Account is deleted');
    }

    if (account.status === 'suspended') {
      throw new ApiError(403, 'Account is suspended');
    }

    req.auth = {
      tokenPayload: payload,
      account,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}