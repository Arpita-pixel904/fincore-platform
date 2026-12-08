import { v4 as uuidv4 } from 'uuid';
import { notificationHub } from '../realtime/notificationHub.js';

class PaymentEventPipeline {
  constructor() {
    this.jobs = new Map();          // jobId -> job object
    this.deadLetterQueue = [];      // Permanently failed jobs after max retries
    this.processedEvents = new Set(); // Idempotency guard for eventId
    this.listeners = [];
  }

  enqueue(eventType, payload, options = {}) {
    const eventId = options.eventId || payload.idempotencyKey || `evt_${uuidv4().slice(0, 8)}`;

    // Idempotency check before creating a duplicate job
    if (this.processedEvents.has(eventId)) {
      return {
        status: 'DUPLICATE_IGNORED',
        eventId,
        message: 'Event already processed by idempotent worker',
      };
    }

    const job = {
      jobId: `job_${uuidv4().slice(0, 8)}`,
      eventId,
      eventType,
      payload,
      status: 'QUEUED', // QUEUED | PROCESSING | COMPLETED | RETRYING | DEAD_LETTER
      attempts: 0,
      maxAttempts: options.maxAttempts || 3,
      backoffMs: 500,
      logs: [`[${new Date().toISOString()}] Enqueued ${eventType} (${eventId})`],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.jobs.set(job.jobId, job);

    // Process asynchronously outside the HTTP request lifecycle
    setImmediate(() => this.processJob(job.jobId));

    return {
      status: 'ENQUEUED',
      jobId: job.jobId,
      eventId: job.eventId,
    };
  }

  async processJob(jobId) {
    const job = this.jobs.get(jobId);
    if (!job || job.status === 'COMPLETED' || job.status === 'DEAD_LETTER') return;

    if (this.processedEvents.has(job.eventId)) {
      job.status = 'COMPLETED';
      job.logs.push(`[${new Date().toISOString()}] Skipped duplicate execution for ${job.eventId}`);
      return;
    }

    job.attempts += 1;
    job.status = 'PROCESSING';
    job.updatedAt = new Date().toISOString();
    job.logs.push(`[${new Date().toISOString()}] Attempt ${job.attempts}/${job.maxAttempts} started`);

    try {
      await this.executeHandler(job);

      // Mark event idempotently completed
      this.processedEvents.add(job.eventId);
      job.status = 'COMPLETED';
      job.updatedAt = new Date().toISOString();
      job.logs.push(`[${new Date().toISOString()}] Completed successfully`);

      notificationHub.publish({
        type: 'SETTLEMENT_UPDATE',
        severity: 'INFO',
        title: 'Settlement Job Completed',
        message: `Event ${job.eventId} (${job.eventType}) settled on attempt ${job.attempts}.`,
        metadata: { jobId: job.jobId, eventId: job.eventId },
      });
    } catch (err) {
      job.logs.push(`[${new Date().toISOString()}] Attempt ${job.attempts} failed: ${err.message}`);

      if (job.attempts < job.maxAttempts) {
        const delay = job.backoffMs * Math.pow(2, job.attempts - 1); // 500ms, 1000ms, 2000ms
        job.status = 'RETRYING';
        job.updatedAt = new Date().toISOString();
        job.logs.push(`[${new Date().toISOString()}] Scheduled exponential retry in ${delay}ms`);

        setTimeout(() => this.processJob(jobId), delay);
      } else {
        job.status = 'DEAD_LETTER';
        job.updatedAt = new Date().toISOString();
        job.failureReason = err.message;
        job.logs.push(`[${new Date().toISOString()}] Moved to Dead-Letter Queue (DLQ)`);
        this.deadLetterQueue.push(job);

        notificationHub.publish({
          type: 'DLQ_ALERT',
          severity: 'CRITICAL',
          title: 'Settlement Moved to Dead-Letter Queue',
          message: `Job ${job.jobId} (${job.eventId}) failed after ${job.maxAttempts} attempts: ${err.message}`,
          metadata: { jobId: job.jobId, eventId: job.eventId },
        });
      }
    }
  }

  async executeHandler(job) {
    // Simulated downstream rail latency (150ms)
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Deterministic failure simulation for testing retry & DLQ behavior
    if (job.payload?.simulateGatewayFailure === true) {
      throw new Error('DOWNSTREAM_NPCI_RAIL_TIMEOUT (504)');
    }

    if (job.payload?.failUntilAttempt && job.attempts < job.payload.failUntilAttempt) {
      throw new Error(`TRANSIENT_BANK_BUSY (Attempt ${job.attempts})`);
    }

    return { settled: true, railRef: `UTR${Date.now()}` };
  }

  replayFromDLQ(jobId) {
    const index = this.deadLetterQueue.findIndex((j) => j.jobId === jobId);
    if (index === -1) return null;

    const [job] = this.deadLetterQueue.splice(index, 1);
    job.attempts = 0;
    job.status = 'QUEUED';
    job.payload.simulateGatewayFailure = false; // Clear forced failure on manual replay
    job.logs.push(`[${new Date().toISOString()}] Manually replayed from DLQ by Finance Admin`);

    setImmediate(() => this.processJob(job.jobId));
    return job;
  }

  getMetrics() {
    const allJobs = Array.from(this.jobs.values());
    return {
      totalJobs: allJobs.length,
      completed: allJobs.filter((j) => j.status === 'COMPLETED').length,
      retrying: allJobs.filter((j) => j.status === 'RETRYING' || j.status === 'PROCESSING').length,
      deadLetterCount: this.deadLetterQueue.length,
      idempotentKeysTracked: this.processedEvents.size,
      recentJobs: allJobs.slice(-10).reverse(),
      deadLetterQueue: this.deadLetterQueue,
    };
  }
}

export const paymentQueue = new PaymentEventPipeline();