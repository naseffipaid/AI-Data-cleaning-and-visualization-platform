import { getAccessSummary } from './rbac.service.js';

export async function access(req, res) {
  const summary = await getAccessSummary(req.auth.account.id);

  return res.status(200).json({
    success: true,
    message: 'Current access summary',
    data: summary,
  });
}