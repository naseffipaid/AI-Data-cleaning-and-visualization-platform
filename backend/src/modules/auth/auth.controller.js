import {
  signupAccount,
  loginAccount,
  googleAuthAccount,
  verifyEmailAccount,
  requestEmailVerificationAccount,
  logoutAccount,
} from './auth.service.js';

export async function signup(req, res) {
  const result = await signupAccount({
    body: req.body,
    ipAddress: req.ip,
    userAgent: req.get('user-agent') ?? null,
  });

  return res.status(201).json({
    success: true,
    message: result.message,
    data: result,
  });
}

export async function login(req, res) {
  const result = await loginAccount({
    body: req.body,
    ipAddress: req.ip,
    userAgent: req.get('user-agent') ?? null,
  });

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    data: result,
  });
}

export async function googleAuth(req, res) {
  const result = await googleAuthAccount({
    credential: req.body.credential,
    ipAddress: req.ip,
    userAgent: req.get('user-agent') ?? null,
  });

  return res.status(200).json({
    success: true,
    message: 'Google sign-in successful',
    data: result,
  });
}

export async function verifyEmail(req, res) {
  const result = await verifyEmailAccount({
    body: req.body,
  });

  return res.status(200).json({
    success: true,
    message: result.message,
    data: result,
  });
}

export async function requestEmailVerification(req, res) {
  const result = await requestEmailVerificationAccount({
    body: req.body,
  });

  return res.status(200).json({
    success: true,
    message: result.message,
    data: result,
  });
}

export async function logout(req, res) {
  const result = await logoutAccount();

  return res.status(200).json({
    success: true,
    message: result.message,
  });
}