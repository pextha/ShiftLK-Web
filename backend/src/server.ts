import app from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

const server = app.listen(env.PORT, () => {
  console.log(`🚀 ShiftLK Backend REST API listening on port ${env.PORT} in ${env.NODE_ENV} mode`);
  console.log(`📡 Health check: http://localhost:${env.PORT}/health`);
  console.log(`📦 API Root: http://localhost:${env.PORT}/api/v1`);
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `❌ Port ${env.PORT} is already in use by another process. Stop the existing backend server or free port ${env.PORT} and try again.`
    );
    process.exit(1);
  }
  throw err;
});

let isShuttingDown = false;
const gracefulShutdown = async (signal: string) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  // Immediately close keep-alive sockets so tsx watch reloads don't hit EADDRINUSE on Windows
  if (typeof server.closeAllConnections === 'function') {
    server.closeAllConnections();
  }

  server.close(async () => {
    console.log('HTTP server closed.');
    await prisma.$disconnect();
    console.log('Database connection disconnected.');
    process.exit(0);
  });

  const forceTimer = setTimeout(() => {
    console.error('Forcefully terminating server.');
    process.exit(1);
  }, 3000);
  forceTimer.unref();
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
