import { appEnv } from './config/env.js';
import { createServer } from './server.js';

const app = createServer();

const start = async () => {
  try {
    await app.listen({ port: appEnv.API_PORT, host: '0.0.0.0' });
  } catch (error) {
    app.log.error(error, 'failed_to_start');
    process.exit(1);
  }
};

void start();
