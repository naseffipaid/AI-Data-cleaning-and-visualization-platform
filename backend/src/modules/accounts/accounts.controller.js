import { getMyProfile } from './accounts.service.js';

export async function me(req, res) {
  const profile = await getMyProfile(req.auth.account.id);

  return res.status(200).json({
    success: true,
    message: 'Current account profile',
    data: profile,
  });
}