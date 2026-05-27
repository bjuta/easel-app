import http from 'node:http';
import { URL } from 'node:url';
import { createJob, getLatestBatchJob } from './jobStore.mjs';

const port = Number(process.env.API_DEV_PORT || 8787);
const WORKER_BASE = process.env.WORKER_BASE_URL || 'http://127.0.0.1:8788';

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  const runMatch = req.method === 'POST' && url.pathname.match(/^\/api\/specimen-batches\/([^/]+)\/run$/);
  const jobsMatch = req.method === 'GET' && url.pathname.match(/^\/api\/specimen-batches\/([^/]+)\/jobs$/);

  if (runMatch) {
    const batchId = runMatch[1];
    console.log(`[API] batch run requested {batchId:${batchId}}`);
    const job = createJob({ batchId });
    console.log(`[API] job created {jobId:${job.id}, batchId:${batchId}}`);

    fetch(`${WORKER_BASE}/worker/jobs/start`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jobId: job.id, batchId }),
    }).catch(() => null);

    return sendJson(res, 200, {
      jobId: job.id,
      batchId: job.batchId,
      status: job.status,
      progress: job.progress,
    });
  }

  if (jobsMatch) {
    const batchId = jobsMatch[1];
    const job = getLatestBatchJob(batchId);
    if (!job) return sendJson(res, 404, { error: 'No job found for batch' });
    console.log(`[API] job polled {jobId:${job.id}, status:${job.status}, progress:${job.progress}}`);
    return sendJson(res, 200, job);
  }

  return sendJson(res, 404, { error: 'Not found' });
});

server.listen(port, () => {
  console.log(`[API] listening on ${port}`);
});
