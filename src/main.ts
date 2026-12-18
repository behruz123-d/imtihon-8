import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  // Bot HTTP server talab qilmaydi: oddiy "application context" yetarli (long polling)
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  app.enableShutdownHooks(); // Ctrl+C bosilganda bot to'g'ri to'xtaydi
  Logger.log('Bot ishlayapti. To‘xtatish: Ctrl+C', 'Bootstrap');
}

bootstrap().catch((e: Error) => {
  Logger.error(e.message, e.stack, 'Bootstrap');
  process.exit(1);
});
