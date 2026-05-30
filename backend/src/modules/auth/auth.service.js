import { OAuth2Client } from 'google-auth-library';
import { pool } from '../../db/pool.js';
import { ApiError } from '../../utils/ApiError.js';
import { hashPassword, comparePassword } from '../../utils/password.js';
import { signAccessToken } from '../../utils/jwt.js';
import { ACCOUNT_STATUS, AUTH_PROVIDER, LOGIN_LOCK_MINUTES } from '../../config/constants.js';
import { ensureDefaultWorkspaceForAccount }
from '../workspaces/workspaces.service.js';
import {
  validateSignupPayload,
  validateLoginPayload,
  validateGooglePayload,
  validateEmailVerificationPayload,
  validateRequestVerificationPayload,
} from './auth.validation.js';
import {
  createAccount,
  createAccountIdentity,
  findAccountByEmail,
  findAccountByGoogleSub,
  incrementFailedLogin,
  logLoginEvent,
  recordSuccessfulAuth,
  resetLoginFailures,
  linkGoogleSub,
  markAccountEmailVerified,
  markAccountIdentityVerified,
} from './auth.repository.js';
import {
  createEmailVerificationChallenge,
  confirmEmailVerificationChallenge,
  requestNewEmailVerificationChallenge,
} from '../verification/verification.service.js';
import { env } from '../../config/env.js';

const googleClient = new OAuth2Client(env.googleClientId);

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
  const { fullName, email, password } = validateSignupPayload(body);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await findAccountByEmail(email, client);
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists. Try Google sign-in or login.');
    }

    const passwordHash = await hashPassword(password);

    const account = await createAccount(client, {
      accountKind: 'customer',
      status: ACCOUNT_STATUS.PENDING,
      fullName,
      email,
      passwordHash,
      emailVerifiedAt: null,
    });

    await ensureDefaultWorkspaceForAccount(client, {
    accountId: account.id,
    accountKind: account.account_kind,
    fullName: account.full_name,
    source: 'signup',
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

    const verification = await createEmailVerificationChallenge({
      accountId: account.id,
      destination: email,
      metadata: { source: 'signup' },
      db: client,
    });

    await client.query('COMMIT');

    return {
      account: sanitizeAccount(account),
      verification: {
        token: verification.rawToken,
        code: verification.rawCode,
        expiresAt: verification.challenge.expires_at,
      },
      message: 'Signup created. Verify your email before login.',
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

    if (account.account_kind === 'customer' && !account.email_verified_at) {
      await logLoginEvent(client, {
        accountId: account.id,
        provider: AUTH_PROVIDER.EMAIL,
        success: false,
        ipAddress,
        userAgent,
        metadata: { reason: 'email_not_verified' },
      });
      throw new ApiError(403, 'Please verify your email before logging in');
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

    await recordSuccessfulAuth(client, {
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

    const refreshedAccount = await findAccountByEmail(email, client);
    const safeAccount = sanitizeAccount(refreshedAccount ?? account);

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

export async function googleAuthAccount({ credential, ipAddress, userAgent }) {
  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: env.googleClientId,
  });

  const payload = ticket.getPayload();

  if (!payload) {
    throw new ApiError(401, 'Invalid Google credential');
  }

  const googleSub = payload.sub;
  const email = (payload.email ?? '').toLowerCase();
  const emailVerified = payload.email_verified === true;
  const fullName = payload.name ?? null;

  if (!googleSub || !email) {
    throw new ApiError(400, 'Google credential did not include required profile data');
  }

  if (!emailVerified) {
    throw new ApiError(403, 'Google email is not verified');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let account = await findAccountByGoogleSub(googleSub, client);

    if (!account) {
      account = await findAccountByEmail(email, client);
    }

    if (account) {
      if (account.account_kind !== 'customer') {
        throw new ApiError(
          403,
          'Google sign-in is only enabled for customer accounts in this flow'
        );
      }

      account = await linkGoogleSub(client, account.id, googleSub);

      await createAccountIdentity(client, {
        accountId: account.id,
        provider: AUTH_PROVIDER.GOOGLE,
        providerSubject: googleSub,
        providerEmail: email,
        verifiedAt: new Date(),
      });

      await markAccountEmailVerified(client, account.id);
      await markAccountIdentityVerified(client, account.id, AUTH_PROVIDER.EMAIL);
    } else {
      account = await createAccount(client, {
        accountKind: 'customer',
        status: ACCOUNT_STATUS.ACTIVE,
        fullName,
        email,
        passwordHash: null,
        googleSub,
        emailVerifiedAt: new Date(),
      });

      await ensureDefaultWorkspaceForAccount(client, {
      accountId: account.id,
      accountKind: account.account_kind,
      fullName: account.full_name,
      source: 'google_auth',
     });

      await createAccountIdentity(client, {
        accountId: account.id,
        provider: AUTH_PROVIDER.GOOGLE,
        providerSubject: googleSub,
        providerEmail: email,
        verifiedAt: new Date(),
      });
    }

    await recordSuccessfulAuth(client, {
      accountId: account.id,
      ipAddress,
      userAgent,
    });

    await logLoginEvent(client, {
      accountId: account.id,
      provider: AUTH_PROVIDER.GOOGLE,
      success: true,
      ipAddress,
      userAgent,
      metadata: {
        source: 'google_auth',
        email_verified: true,
      },
    });

    const accessToken = signAccessToken({
      sub: account.id,
      email: account.email,
      kind: account.account_kind,
    });

    const refreshedAccount = await findAccountByEmail(email, client);

    await client.query('COMMIT');

    return {
      account: sanitizeAccount(refreshedAccount ?? account),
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

export async function verifyEmailAccount({ body }) {
  const { token, code, email } = validateEmailVerificationPayload(body);
  const account = await confirmEmailVerificationChallenge({
    token,
    code,
    email,
  });

  if (!account) {
    throw new ApiError(400, 'Email verification failed');
  }

  const accessToken = signAccessToken({
    sub: account.id,
    email: account.email,
    kind: account.account_kind,
  });

  return {
    account: sanitizeAccount(account),
    accessToken,
    message: 'Email verified successfully',
  };
}

export async function requestEmailVerificationAccount({ body }) {
  const { email } = validateRequestVerificationPayload(body);
  const result = await requestNewEmailVerificationChallenge(email);

  return {
    account: sanitizeAccount(result.account),
    verification: {
      token: result.verification.rawToken,
      code: result.verification.rawCode,
      expiresAt: result.verification.challenge.expires_at,
    },
    message: 'Verification code/token generated',
  };
}

export async function logoutAccount() {
  return {
    message: 'Logout is client-side for JWT. Clear the token on the frontend.',
  };
}