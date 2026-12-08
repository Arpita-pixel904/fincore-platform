import jwt from 'jsonwebtoken';
import { authStore } from '../data/store.js';

export const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing or invalid Bearer token' },
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fincore_super_secret_jwt_key_2026');
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: { code: 'TOKEN_EXPIRED_OR_INVALID', message: 'JWT verification failed' },
    });
  }
};

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN_ROLE',
          message: `Access denied. Required role: ${allowedRoles.join(' or ')}`,
        },
      });
    }
    next();
  };
};

export const requireStepUpMFA = (req, res, next) => {
  const amount = Number(req.body?.amount || 0);
  if (amount <= 10000) {
    return next(); // Transfers <= 10,000 INR do not require step-up OTP
  }

  const challengeId = req.headers['x-mfa-challenge-id'];
  const otp = req.headers['x-mfa-otp'];

  if (!challengeId || !otp) {
    return res.status(428).json({
      success: false,
      error: {
        code: 'STEP_UP_MFA_REQUIRED',
        message: 'Transfers above ₹10,000 require x-mfa-challenge-id and x-mfa-otp headers',
      },
    });
  }

  const record = authStore.mfaChallenges.get(challengeId);
  if (!record || record.userId !== req.user.id || record.otp !== String(otp) || Date.now() > record.expiresAt) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_MFA_OTP', message: 'Invalid or expired transaction MFA OTP' },
    });
  }

  authStore.mfaChallenges.delete(challengeId); // Single-use OTP
  next();
};