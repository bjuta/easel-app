import { appEnv } from '../config/env.js';

type JobStatus = 'queued' | 'processing' | 'done' | 'failed';

const inMemoryQueue = new Map<string, JobStatus>();

export function queueStatus(): 'configured' | 'missing' {
  return appEnv.QUEUE_URL ? 'configured' : 'missing';
}

export async function enqueueJob(jobId: string): Promise<void> {
  // TODO: replace with SQS or chosen queue adapter in non-development environments.
  inMemoryQueue.set(jobId, 'queued');
}

export async function getJobStatus(jobId: string): Promise<JobStatus | 'missing'> {
  return inMemoryQueue.get(jobId) ?? 'missing';
}
