import crypto from 'node:crypto';
import { pool } from '../../db/pool.js';
import { ApiError } from '../../utils/ApiError.js';
import { VERIFICATION_PURPOSE } from '../../config/constants.js';
import {
  createChallenge,
  findPendingChallengeByTokenHash,
  findPendingChallengeByCodeHash,
  markChallengeVerified,
  revokePendingChallengesForAccount,
} from './verification.repository.js';
import {
  findAccountByEmail,
  findAccountById,
  markAccountEmailVerified,
  markAccountIdentityVerified,
} from '../auth/auth.repository.js';

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function createRawChallenge() {
  const code = crypto.randomInt(100000, 1000000).toString();
  const token = crypto.randomBytes(32).toString('hex');
  return { code, token };
}

function buildExpiresAt(minutes = 15) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

export async function createEmailVerificationChallenge({
  accountId,
  destination,
  metadata = {},
  expiresInMinutes = 15,
  db = pool,
}) {
  const raw = createRawChallenge();

  const challenge = await createChallenge(db, {
    accountId,
    purpose: VERIFICATION_PURPOSE.EMAIL_VERIFICATION,
    destination,
    codeHash: sha256(raw.code),
    tokenHash: sha256(raw.token),
    expiresAt: buildExpiresAt(expiresInMinutes),
    metadata,
  });

  return {
    rawCode: raw.code,
    rawToken: raw.token,
    challenge,
  };
}

export async function confirmEmailVerificationChallenge({ token, code, email }) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let challenge = null;

    if (token) {
      challenge = await findPendingChallengeByTokenHash(sha256(token), client);
    } else if (code && email) {
      challenge = await findPendingChallengeByCodeHash(sha256(code), email, client);
    } else {
      throw new ApiError(400, 'Provide either token, or code + email');
    }

    if (!challenge) {
      throw new ApiError(400, 'Verification token is invalid or expired');
    }

    await markChallengeVerified(client, challenge.id);
    await markAccountEmailVerified(client, challenge.account_id);
    await markAccountIdentityVerified(client, challenge.account_id, 'email');

    const account = await findAccountById(challenge.account_id, client);

    await client.query('COMMIT');

    return account;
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

export async function requestNewEmailVerificationChallenge(email) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const account = await findAccountByEmail(email, client);

    if (!account) {
      throw new ApiError(404, 'Account not found');
    }

    if (account.email_verified_at) {
      throw new ApiError(409, 'Email is already verified');
    }

    await revokePendingChallengesForAccount(client, account.id, VERIFICATION_PURPOSE.EMAIL_VERIFICATION);

    const verification = await createEmailVerificationChallenge({
      accountId: account.id,
      destination: account.email,
      metadata: { source: 'resend' },
      db: client,
    });

    await client.query('COMMIT');

    return {
      account,
      verification,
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