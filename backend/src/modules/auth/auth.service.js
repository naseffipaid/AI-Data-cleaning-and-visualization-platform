import { pool } from '../../db/pool.js';
import { ApiError } from '../../utils/ApiError.js';
import { hashPassword, comparePassword } from '../../utils/password.js';
import { signAccessToken } from '../../utils/jwt.js';
import { ACCOUNT_STATUS, AUTH_PROVIDER, LOGIN_LOCK_MINUTES } from '../../config/constants.js';
import {
  validateSignupPayload,
  validateLoginPayload,
} from './auth.validation.js';
import {
  createAccount,
  createAccountIdentity,
  findAccountByEmail,
  incrementFailedLogin,
  logLoginEvent,
  resetLoginFailures,
} from './auth.repository.js';

function sanitizeAccount(account) {
  if (!account) {
    return null;
  }

  const {
    password_hash,
    failed_login_count,
    last_failed_at,
    locked_until,
    last_seen_ip,
    last_seen_user_agent,
    ...safeAccount
  } = account;

  return safeAccount;
}

function isLockedUntilFuture(lockedUntil) {
  if (!lockedUntil) {
    return false;
  }

  return new Date(lockedUntil).getTime() > Date.now();
}

export async function signupAccount({ body, ipAddress, userAgent }) {
  const { fullName, email, password, accountKind } = validateSignupPayload(body);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await findAccountByEmail(email, client);
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(password);

    const account = await createAccount(client, {
      accountKind,
      status: ACCOUNT_STATUS.ACTIVE,
      fullName,
      email,
      passwordHash,
      emailVerifiedAt: null,
    });

    await createAccountIdentity(client, {
      accountId: account.id,
      provider: AUTH_PROVIDER.EMAIL,
      providerSubject: `local:${account.id}`,
      providerEmail: email,
      verifiedAt: null,
    });

    await logLoginEvent(client, {
      accountId: account.id,
      provider: AUTH_PROVIDER.EMAIL,
      success: true,
      ipAddress,
      userAgent,
      metadata: {
        source: 'signup',
      },
    });

    const accessToken = signAccessToken({
      sub: account.id,
      email: account.email,
      kind: account.account_kind,
    });

    await client.query('COMMIT');

    return {
      account: sanitizeAccount(account),
      accessToken,
    };
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback errors
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function loginAccount({ body, ipAddress, userAgent }) {
  const { email, password } = validateLoginPayload(body);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const account = await findAccountByEmail(email, client);

    if (!account) {
      throw new ApiError(401, 'Invalid email or password');
    }

    if (account.status === ACCOUNT_STATUS.DELETED || account.deleted_at) {
      throw new ApiError(403, 'Account is deleted');
    }

    if (account.status === ACCOUNT_STATUS.SUSPENDED) {
      await logLoginEvent(client, {
        accountId: account.id,
        provider: AUTH_PROVIDER.EMAIL,
        success: false,
        ipAddress,
        userAgent,
        metadata: { reason: 'suspended' },
      });
      throw new ApiError(403, 'Account is suspended');
    }

    if (isLockedUntilFuture(account.locked_until)) {
      await logLoginEvent(client, {
        accountId: account.id,
        provider: AUTH_PROVIDER.EMAIL,
        success: false,
        ipAddress,
        userAgent,
        metadata: {
          reason: 'locked',
          locked_until: account.locked_until,
        },
      });

      throw new ApiError(
        423,
        `Account is temporarily locked for ${LOGIN_LOCK_MINUTES} minutes`
      );
    }

    if (!account.password_hash) {
      throw new ApiError(400, 'Password login is not enabled for this account');
    }

    const isPasswordValid = await comparePassword(password, account.password_hash);

    if (!isPasswordValid) {
      await incrementFailedLogin(client, account.id);

      await logLoginEvent(client, {
        accountId: account.id,
        provider: AUTH_PROVIDER.EMAIL,
        success: false,
        ipAddress,
        userAgent,
        metadata: { reason: 'bad_password' },
      });

      throw new ApiError(401, 'Invalid email or password');
    }

    await resetLoginFailures(client, {
      accountId: account.id,
      ipAddress,
      userAgent,
    });

    await logLoginEvent(client, {
      accountId: account.id,
      provider: AUTH_PROVIDER.EMAIL,
      success: true,
      ipAddress,
      userAgent,
      metadata: { source: 'login' },
    });

    const safeAccount = sanitizeAccount(account);

    const accessToken = signAccessToken({
      sub: safeAccount.id,
      email: safeAccount.email,
      kind: safeAccount.account_kind,
    });

    await client.query('COMMIT');

    return {
      account: safeAccount,
      accessToken,
    };
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback errors
    }

    throw error;
  } finally {
    client.release();
  }
}