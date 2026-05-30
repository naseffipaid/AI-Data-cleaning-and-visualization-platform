import {
  activateMyWorkspace,
  archiveMyWorkspace,
  createSessionInWorkspace,
  createWorkspaceWithStarterSession,
  getMyWorkspace,
  getMyWorkspaceSession,
  listMyWorkspaceSessions,
  listMyWorkspaces,
  renameMyWorkspace,
  renameMyWorkspaceSession,
} from './workspaces.service.js';

export async function addWorkspace(req, res) {
  const result = await createWorkspaceWithStarterSession({
    accountId: req.auth.account.id,
    body: req.body,
  });

  return res.status(201).json({
    success: true,
    message: 'Workspace created successfully',
    data: result,
  });
}

export async function getWorkspaces(req, res) {
  const workspaces = await listMyWorkspaces(req.auth.account.id);

  return res.status(200).json({
    success: true,
    message: 'Workspaces loaded successfully',
    data: workspaces,
  });
}

export async function getWorkspace(req, res) {
  const workspace = await getMyWorkspace(
    req.auth.account.id,
    req.params.workspaceId
  );

  return res.status(200).json({
    success: true,
    message: 'Workspace loaded successfully',
    data: workspace,
  });
}

export async function updateWorkspace(req, res) {
  const workspace = await renameMyWorkspace(
    req.auth.account.id,
    req.params.workspaceId,
    req.body
  );

  return res.status(200).json({
    success: true,
    message: 'Workspace updated successfully',
    data: workspace,
  });
}

export async function archiveWorkspace(req, res) {
  const workspace = await archiveMyWorkspace(
    req.auth.account.id,
    req.params.workspaceId
  );

  return res.status(200).json({
    success: true,
    message: 'Workspace archived successfully',
    data: workspace,
  });
}

export async function activateWorkspace(req, res) {
  const workspace = await activateMyWorkspace(
    req.auth.account.id,
    req.params.workspaceId
  );

  return res.status(200).json({
    success: true,
    message: 'Workspace activated successfully',
    data: workspace,
  });
}

export async function addSession(req, res) {
  const session = await createSessionInWorkspace(
    req.auth.account.id,
    req.params.workspaceId,
    req.body
  );

  return res.status(201).json({
    success: true,
    message: 'Session created successfully',
    data: session,
  });
}

export async function getSessions(req, res) {
  const sessions = await listMyWorkspaceSessions(
    req.auth.account.id,
    req.params.workspaceId
  );

  return res.status(200).json({
    success: true,
    message: 'Sessions loaded successfully',
    data: sessions,
  });
}

export async function getSession(req, res) {
  const session = await getMyWorkspaceSession(
    req.auth.account.id,
    req.params.workspaceId,
    req.params.sessionId
  );

  return res.status(200).json({
    success: true,
    message: 'Session loaded successfully',
    data: session,
  });
}

export async function updateSession(req, res) {
  const session = await renameMyWorkspaceSession(
    req.auth.account.id,
    req.params.workspaceId,
    req.params.sessionId,
    req.body
  );

  return res.status(200).json({
    success: true,
    message: 'Session updated successfully',
    data: session,
  });
}