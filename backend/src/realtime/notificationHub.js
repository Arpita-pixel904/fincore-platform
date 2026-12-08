import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';

class FinCoreNotificationHub extends EventEmitter {
  constructor() {
    super();
    this.clients = new Map(); // clientId -> { res, userId, role }
    this.notifications = [
      {
        id: 'ntf_genesis_01',
        type: 'SYSTEM_SECURITY',
        severity: 'INFO',
        title: 'Ledger Integrity Verified',
        message: 'Double-entry PostgreSQL triggers & step-up MFA active.',
        read: false,
        createdAt: new Date().toISOString(),
      },
    ];
  }

  addClient(res, user = {}) {
    const clientId = `sse_${uuidv4().slice(0, 8)}`;
    this.clients.set(clientId, {
      res,
      userId: user.id || 'anonymous',
      role: user.role || 'GUEST',
    });

    // Send initial connection confirmation event
    this.sendToClient(res, 'CONNECTED', {
      clientId,
      message: 'Connected to FinCore Real-Time Activity Stream',
      timestamp: new Date().toISOString(),
    });

    return clientId;
  }

  removeClient(clientId) {
    this.clients.delete(clientId);
  }

  sendToClient(res, eventName, data) {
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }

  publish({ type, severity = 'INFO', title, message, metadata = {} }) {
    const notification = {
      id: `ntf_${uuidv4().slice(0, 8)}`,
      type, // TRANSFER_SENT | SETTLEMENT_UPDATE | RISK_ALERT | DLQ_ALERT
      severity, // INFO | WARNING | CRITICAL
      title,
      message,
      metadata,
      read: false,
      createdAt: new Date().toISOString(),
    };

    this.notifications.unshift(notification);
    if (this.notifications.length > 50) {
      this.notifications.pop();
    }

    // Broadcast to all active SSE clients
    for (const [, client] of this.clients.entries()) {
      this.sendToClient(client.res, 'ACTIVITY_EVENT', notification);
    }

    return notification;
  }

  getAll() {
    return {
      activeSubscribers: this.clients.size,
      unreadCount: this.notifications.filter((n) => !n.read).length,
      items: this.notifications,
    };
  }

  markAsRead(id) {
    const item = this.notifications.find((n) => n.id === id);
    if (!item) return null;
    item.read = true;
    return item;
  }
}

export const notificationHub = new FinCoreNotificationHub();