import http from 'node:http';
import { updateJob } from './jobStore.mjs';

const port = Number(process.env.WORKER_DEV_PORT || 8788);

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

function processJob(jobId, batchId) {
  console.log(`[Worker] job received {jobId:${jobId}, batchId:${batchId}}`);
  updateJob(jobId, { status: 'running', progress: 5, message: 'Starting generation' });

  const checkpoints = [20, 40, 60, 80, 95, 100];
  checkpoints.forEach((progress, index) => {
    setTimeout(() => {
      if (progress < 100) {
        console.log(`[Worker] job progress {jobId:${jobId}, progress:${progress}}`);
        updateJob(jobId, { status: 'running', progress, message: `Generating (${progress}%)` });
        return;
      }

      const result = { createdSpecimens: 24, reviewQueueReady: true };
      console.log(`[Worker] job completed {jobId:${jobId}, result:${JSON.stringify(result)}}`);
      updateJob(jobId, { status: 'completed', progress: 100, message: 'Completed', result });
    }, 2000 * (index + 1));
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/worker/jobs/start') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });

    req.on('end', () => {
      const { jobId, batchId } = JSON.parse(body || '{}');
      processJob(jobId, batchId);
      sendJson(res, 202, { ok: true });
    });
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    return sendJson(res, 200, { ok: true });
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(port, () => {
  console.log(`[Worker] listening on ${port}`);
});
