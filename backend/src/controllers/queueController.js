import { paymentQueue } from '../workers/paymentQueue.js';

export const dispatchPaymentEvent = (req, res) => {
  const {
    eventType = 'SETTLEMENT_DISPATCH',
    eventId,
    transactionId,
    amount,
    rail = 'IMPS',
    simulateGatewayFailure = false,
    failUntilAttempt = null,
  } = req.body;

  const result = paymentQueue.enqueue(
    eventType,
    {
      transactionId: transactionId || `tx_${Date.now()}`,
      amount: Number(amount || 1500),
      rail,
      simulateGatewayFailure,
      failUntilAttempt,
    },
    { eventId }
  );

  const statusCode = result.status === 'DUPLICATE_IGNORED' ? 200 : 202;
  res.status(statusCode).json({
    success: true,
    data: result,
  });
};

export const getQueueDashboard = (req, res) => {
  res.json({
    success: true,
    data: paymentQueue.getMetrics(),
  });
};

export const replayDeadLetterJob = (req, res) => {
  const { jobId } = req.params;
  const replayed = paymentQueue.replayFromDLQ(jobId);

  if (!replayed) {
    return res.status(404).json({
      success: false,
      error: { code: 'DLQ_JOB_NOT_FOUND', message: `No job ${jobId} in Dead-Letter Queue` },
    });
  }

  res.json({
    success: true,
    message: `Job ${jobId} re-queued for settlement processing`,
    data: replayed,
  });
};