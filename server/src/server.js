const app = require('./app');
const { PORT, NODE_ENV } = require('./config/env');
const { initCronJobs } = require('./utils/cronJobs');

const server = app.listen(PORT, () => {
  console.log(`========================================`);
  console.log(`🚀 AMS API Server running in ${NODE_ENV} mode`);
  console.log(`📡 Listening on http://localhost:${PORT}`);
  console.log(`🩺 Health check: http://localhost:${PORT}/health`);
  console.log(`========================================`);

  // Start background schedulers
  initCronJobs();
});

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});
