import { appEnv } from './config/env.js';
import { createServer } from './server.js';

process.on('unhandledRejection', (error) => {
  console.error('unhandled_rejection', error);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('uncaught_exception', error);
  process.exit(1);
});

async function main() {
  console.log('starting_easel_api');

  const app = await createServer();
  console.log('server_created');

  const address = await app.listen({
    port: appEnv.API_PORT,
    host: '0.0.0.0'
  });

  app.log.info({ address }, 'server_listening');
}

main().catch((error) => {
  console.error('failed_to_start', error);
  process.exit(1);
});
