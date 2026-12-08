import jwt from 'jsonwebtoken';
import { notificationHub } from '../realtime/notificationHub.js';

export const streamNotifications = (req, res) => {
  // Support token via Authorization header OR ?token= query param (for browser EventSource)
  let user = { id: 'stream_guest', role: 'CUSTOMER' };
  const rawToken =
    req.headers.authorization?.split(' ')[1] || req.query.token;

  if (rawToken) {
    try {
      user = jwt.verify(
        rawToken,
        process.env.JWT_SECRET || 'fincore_super_secret_jwt_key_2026'
      );
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid stream token' });
    }
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const clientId = notificationHub.addClient(res, user);

  // Keep-alive heartbeat every 15 seconds
  const heartbeat = setInterval(() => {
    res.write(`: heartbeat ${new Date().toISOString()}\n\n`);
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    notificationHub.removeClient(clientId);
  });
};

export const listNotifications = (req, res) => {
  res.json({
    success: true,
    data: notificationHub.getAll(),
  });
};

export const triggerTestAlert = (req, res) => {
  const {
    type = 'RISK_ALERT',
    severity = 'WARNING',
    title = 'Velocity Spike Detected',
    message = '3 rapid outbound transfers detected within 10 minutes on FC-0049-8821.',
  } = req.body || {};

  const created = notificationHub.publish({ type, severity, title, message });
  res.status(201).json({
    success: true,
    data: created,
  });
};

export const markNotificationRead = (req, res) => {
  const updated = notificationHub.markAsRead(req.params.id);
  if (!updated) {
    return res.status(404).json({ success: false, message: 'Notification not found' });
  }
  res.json({ success: true, data: updated });
};