const intervalMs = Number(process.env.WORKER_TICK_MS ?? 30000);

console.log('Worker skeleton started. No real jobs are running.');
setInterval(() => {
  console.log('Worker heartbeat: idle');
}, intervalMs);
