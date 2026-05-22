import { signupAccount, loginAccount } from './auth.service.js';

export async function signup(req, res) {
  const result = await signupAccount({
    body: req.body,
    ipAddress: req.ip,
    userAgent: req.get('user-agent') ?? null,
  });

  return res.status(201).json({
    success: true,
    message: 'Account created successfully',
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

export async function logout(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Logout is client-side for JWT. Clear the token on the frontend.',
  });
}