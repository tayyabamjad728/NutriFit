// Runs the whole Express API as ONE Netlify Function.
// Requests to /api/* are redirected here by netlify.toml.
import serverless from 'serverless-http';
import { createApp } from '../../src/app.js';

const run = serverless(createApp());

export const handler = async (event, context) => {
  // Netlify may give us either the original path (/api/health) or the function path
  // (/.netlify/functions/api/health). Either way, Express must see /api/health.
  const prefix = '/.netlify/functions/api';
  let path = event.path || '/';
  if (path.startsWith(prefix)) path = path.slice(prefix.length) || '/';
  if (!path.startsWith('/api')) path = '/api' + (path.startsWith('/') ? path : `/${path}`);
  return run({ ...event, path }, context);
};
