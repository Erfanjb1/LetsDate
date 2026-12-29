import { createApp } from './app';
import type { AppContainer } from './presentation/container';

async function bootstrap() {
  const app = await createApp();
  const container = app.locals.container as AppContainer;
  const port = Number(process.env.PORT || 3000);

  const runReminders = () => {
    container.shareService
      .dispatchDueReminders()
      .catch((err) => console.error('[Reminders] failed:', err));
  };
  runReminders();
  const reminderTimer = setInterval(runReminders, 60 * 60 * 1000);
  reminderTimer.unref?.();

  app.listen(port, '0.0.0.0', () => {
    console.log(`[LetsDate] Server listening on http://0.0.0.0:${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap server:', err);
  process.exit(1);
});
