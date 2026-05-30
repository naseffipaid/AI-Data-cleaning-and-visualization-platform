import { pool } from '../../db/pool.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  validateCreateWorkspacePayload,
  validateUpdateWorkspacePayload,
  validateCreateSessionPayload,
  validateUpdateSessionPayload,
} from './workspaces.validation.js';
import {
  createSession,
  createWorkspace,
  findSessionByIdAndWorkspace,
  findWorkspaceByIdAndOwner,
  listSessionsByWorkspace,
  listWorkspacesByOwner,
  setWorkspaceActiveState,
  updateSession,
  updateWorkspace,
} from './workspaces.repository.js';

function defaultWorkspaceName(fullName) {
  if (fullName && fullName.trim()) {
    return `${fullName.trim()}'s Workspace`;
  }

  return 'My Workspace';
}

async function tx(fn) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback issues
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function ensureDefaultWorkspaceForAccount(
  client,
  { accountId, accountKind, fullName, source = 'signup' }
) {
  if (accountKind !== 'customer') {
    return {
      created: false,
      workspace: null,
      session: null,
    };
  }

  const existingWorkspaces = await listWorkspacesByOwner(accountId, client);

  if (existingWorkspaces.length > 0) {
    const existingWorkspace = existingWorkspaces[0];
    const sessions = await listSessionsByWorkspace(
      existingWorkspace.id,
      accountId,
      client
    );

    if (sessions.length > 0) {
      return {
        created: false,
        workspace: existingWorkspace,
        session: sessions[0],
      };
    }

    const starterSession = await createSession(client, {
      workspaceId: existingWorkspace.id,
      ownerAccountId: accountId,
      sessionTitle: 'Starter Session',
      metadata: { source, bootstrap: true },
    });

    return {
      created: false,
      workspace: existingWorkspace,
      session: starterSession,
    };
  }

  const workspace = await createWorkspace(client, {
    ownerAccountId: accountId,
    workspaceName: defaultWorkspaceName(fullName),
    metadata: {
      source,
      bootstrap: true,
      kind: 'default',
    },
  });

  const session = await createSession(client, {
    workspaceId: workspace.id,
    ownerAccountId: accountId,
    sessionTitle: 'Starter Session',
    metadata: {
      source,
      bootstrap: true,
      kind: 'default',
    },
  });

  return {
    created: true,
    workspace,
    session,
  };
}

export async function createWorkspaceWithStarterSession({ accountId, body }) {
  const { workspaceName, description, starterSessionTitle } =
    validateCreateWorkspacePayload(body);

  return tx(async (client) => {
    const workspace = await createWorkspace(client, {
      ownerAccountId: accountId,
      workspaceName,
      description,
      metadata: {
        source: 'manual',
        bootstrap: true,
      },
    });

    const session = await createSession(client, {
      workspaceId: workspace.id,
      ownerAccountId: accountId,
      sessionTitle: starterSessionTitle,
      metadata: {
        source: 'manual',
        bootstrap: true,
      },
    });

    return {
      workspace,
      session,
    };
  });
}

export async function listMyWorkspaces(accountId) {
  return listWorkspacesByOwner(accountId);
}

export async function getMyWorkspace(accountId, workspaceId) {
  const workspace = await findWorkspaceByIdAndOwner(workspaceId, accountId);

  if (!workspace) {
    throw new ApiError(404, 'Workspace not found');
  }

  return workspace;
}

export async function renameMyWorkspace(accountId, workspaceId, body) {
  const { workspaceName } = validateUpdateWorkspacePayload(body);

  return tx(async (client) => {
    const workspace = await updateWorkspace(client, {
      workspaceId,
      ownerAccountId: accountId,
      workspaceName,
    });

    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    return workspace;
  });
}

export async function archiveMyWorkspace(accountId, workspaceId) {
  return tx(async (client) => {
    const workspace = await setWorkspaceActiveState(client, {
      workspaceId,
      ownerAccountId: accountId,
      isActive: false,
    });

    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    return workspace;
  });
}

export async function activateMyWorkspace(accountId, workspaceId) {
  return tx(async (client) => {
    const workspace = await setWorkspaceActiveState(client, {
      workspaceId,
      ownerAccountId: accountId,
      isActive: true,
    });

    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    return workspace;
  });
}

export async function createSessionInWorkspace(accountId, workspaceId, body) {
  const { sessionTitle } = validateCreateSessionPayload(body);

  return tx(async (client) => {
    const workspace = await findWorkspaceByIdAndOwner(
      workspaceId,
      accountId,
      client
    );

    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    return createSession(client, {
      workspaceId,
      ownerAccountId: accountId,
      sessionTitle,
      metadata: {
        source: 'manual',
      },
    });
  });
}

export async function listMyWorkspaceSessions(accountId, workspaceId) {
  const workspace = await findWorkspaceByIdAndOwner(workspaceId, accountId);

  if (!workspace) {
    throw new ApiError(404, 'Workspace not found');
  }

  return listSessionsByWorkspace(workspaceId, accountId);
}

export async function getMyWorkspaceSession(accountId, workspaceId, sessionId) {
  const session = await findSessionByIdAndWorkspace(
    sessionId,
    workspaceId,
    accountId
  );

  if (!session) {
    throw new ApiError(404, 'Session not found');
  }

  return session;
}

export async function renameMyWorkspaceSession(
  accountId,
  workspaceId,
  sessionId,
  body
) {
  const { sessionTitle } = validateUpdateSessionPayload(body);

  return tx(async (client) => {
    const session = await updateSession(client, {
      sessionId,
      workspaceId,
      ownerAccountId: accountId,
      sessionTitle,
    });

    if (!session) {
      throw new ApiError(404, 'Session not found');
    }

    return session;
  });
}