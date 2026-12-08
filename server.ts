import { createApp } from './backend/app.ts';
import { ENV } from './backend/config/env.ts';

async function main(): Promise<void> {
  const app = await createApp();
  app.listen(ENV.port, '0.0.0.0', () => {
    console.log(`Pulse IQ server listening on http://0.0.0.0:${ENV.port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start Pulse IQ server:', err);
  process.exit(1);
});
