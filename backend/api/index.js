// Vercel serverless entry: every /api/* request is sent here (see vercel.json).
// If the app fails to start, the real reason is shown in the browser (and in the logs).
let app;
let startupError;

try {
  const { createApp } = await import('../src/app.js');
  app = createApp();
} catch (err) {
  startupError = err;
  console.error('[startup] failed:', err);
}

export default function handler(req, res) {
  if (startupError) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Backend failed to start',
      reason: startupError.message,
    }));
    return;
  }
  return app(req, res);
}
