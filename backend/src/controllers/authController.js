import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { authStore } from '../data/store.js';

export const initiateLogin = (req, res) => {
  const { email } = req.body;
  const user = authStore.users.find((u) => u.email === email);

  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  const challengeId = `mfa_${uuidv4().slice(0, 8)}`;
  const otp = '482910'; // Deterministic demo OTP for testing & evaluation

  authStore.mfaChallenges.set(challengeId, {
    userId: user.id,
    otp,
    purpose: 'LOGIN',
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  res.json({
    success: true,
    message: 'MFA OTP issued. Verify via /api/auth/verify-mfa',
    data: {
      challengeId,
      simulatedOtpHint: otp,
      role: user.role,
    },
  });
};

export const verifyLoginMFA = (req, res) => {
  const { challengeId, otp } = req.body;
  const challenge = authStore.mfaChallenges.get(challengeId);

  if (!challenge || challenge.otp !== String(otp) || Date.now() > challenge.expiresAt) {
    return res.status(401).json({ success: false, message: 'Invalid or expired MFA OTP' });
  }

  const user = authStore.users.find((u) => u.id === challenge.userId);
  authStore.mfaChallenges.delete(challengeId);

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      accountId: user.accountId,
    },
    process.env.JWT_SECRET || 'fincore_super_secret_jwt_key_2026',
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );

  res.json({
    success: true,
    data: {
      accessToken: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        accountId: user.accountId,
      },
    },
  });
};

export const createTransactionChallenge = (req, res) => {
  const challengeId = `tx_mfa_${uuidv4().slice(0, 8)}`;
  const otp = '917305';

  authStore.mfaChallenges.set(challengeId, {
    userId: req.user.id,
    otp,
    purpose: 'TRANSACTION_CONFIRMATION',
    expiresAt: Date.now() + 3 * 60 * 1000,
  });

  res.status(201).json({
    success: true,
    data: {
      challengeId,
      simulatedOtpHint: otp,
      expiresInSeconds: 180,
    },
  });
};