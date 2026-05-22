import {
  createManagedAccount,
  assignRolesToAccount,
} from './admin-accounts.service.js';

export async function createAccount(req, res) {
  const result = await createManagedAccount({
    body: req.body,
    actorAccountId: req.auth.account.id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent') ?? null,
  });

  return res.status(201).json({
    success: true,
    message: 'Managed account created successfully',
    data: result,
  });
}

export async function assignRoles(req, res) {
  const result = await assignRolesToAccount({
    accountId: req.params.accountId,
    body: req.body,
    actorAccountId: req.auth.account.id,
    ipAddress: req.ip,
  });

  return res.status(200).json({
    success: true,
    message: 'Roles assigned successfully',
    data: result,
  });
}