import { ApiError } from '../../utils/ApiError.js';
import { getAccountById } from './accounts.repository.js';

export async function getMyProfile(accountId) {
  const account = await getAccountById(accountId);

  if (!account) {
    throw new ApiError(404, 'Account not found');
  }

  return account;
}