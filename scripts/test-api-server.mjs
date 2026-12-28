import http from 'node:http';

const PORT = Number(process.env.PORT || 4011);
const allowedStatuses = ['pending', 'shipped', 'delivered'];
const createdAt = '2026-11-07T10:30:00Z';
const orders = [
  { id: 1, status: 'pending', created_at: createdAt },
  { id: 2, status: 'shipped', created_at: createdAt },
];

function send(res, status, body, contentType = 'application/json') {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(JSON.stringify(body));
}

function problem(res, status, title, detail) {
  return send(res, status, {
    type: `urn:orders-api:problems:${status}`,
    title,
    status,
    detail,
  }, 'application/problem+json');
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const pathname = url.pathname;
  const requestedStatus = req.headers['x-mock-response-code'];

  if (req.method === 'GET' && pathname === '/health') {
    return send(res, 200, { status: 'ok' });
  }

  if (requestedStatus === '401') {
    return problem(res, 401, 'Unauthorized', 'A valid Supabase Auth access token is required.');
  }

  if (req.method === 'GET' && pathname === '/orders') {
    const limit = url.searchParams.has('limit') ? Number(url.searchParams.get('limit')) : 50;
    const offset = url.searchParams.has('offset') ? Number(url.searchParams.get('offset')) : 0;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0) {
      return problem(res, 400, 'Invalid pagination', 'limit must be an integer from 1 to 100 and offset must be a non-negative integer.');
    }
    if (requestedStatus === '400') {
      return problem(res, 400, 'Bad Request', 'Invalid query parameters.');
    }
    return send(res, 200, orders.slice(offset, offset + limit));
  }

  if (req.method === 'POST' && pathname === '/orders') {
    let body;
    try {
      body = await readJson(req);
    } catch {
      return problem(res, 400, 'Invalid JSON', 'The request body must contain valid JSON.');
    }
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || !allowedStatuses.includes(body.status)) {
      return problem(res, 400, 'Invalid order', 'status is required and must be pending, shipped, or delivered. No other fields are accepted.');
    }
    return send(res, 201, { id: 3, status: body.status, created_at: createdAt });
  }

  const orderMatch = pathname.match(/^\/orders\/([^/]+)$/);
  if (req.method === 'GET' && orderMatch) {
    const rawId = orderMatch[1];
    if (!/^[1-9]\d*$/.test(rawId)) {
      return problem(res, 400, 'Invalid order ID', 'The order ID must be a positive integer.');
    }
    const order = orders.find(item => item.id === Number(rawId));
    if (requestedStatus === '404' || !order) {
      return problem(res, 404, 'Order not found', 'No order was found for the supplied identifier.');
    }
    return send(res, 200, order);
  }

  return problem(res, 404, 'Not Found', 'The requested endpoint was not found.');
});

server.on('error', error => {
  console.error('Test mock server error:', error.message);
  process.exitCode = 1;
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Test mock server listening on 127.0.0.1:${PORT}`);
});
