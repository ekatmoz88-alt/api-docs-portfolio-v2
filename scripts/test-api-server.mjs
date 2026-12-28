import http from 'node:http';

const PORT = Number(process.env.PORT || 4011);
const createdAt = '2026-11-07T10:30:00Z';
const cases = [
  { id: 1, version: 1, invalid: false, in_checklist: false, case_type_id: 2, department_id: 7, case_status_id: 3, created_at: createdAt, invalid_at: null, case_number: 'CASE-001', archive_case_number: null, description: 'Synthetic case one' },
  { id: 2, version: 1, invalid: false, in_checklist: true, case_type_id: 4, department_id: 7, case_status_id: 5, created_at: createdAt, invalid_at: null, case_number: 'CASE-002', archive_case_number: null, description: 'Synthetic case two' },
];

function send(res, status, body, contentType = 'application/json') {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(JSON.stringify(body));
}

function problem(res, status, title, detail) {
  return send(res, status, { type: `urn:orders-api:problems:${status}`, title, status, detail }, 'application/problem+json');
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
  if (req.method === 'GET' && pathname === '/health') return send(res, 200, { status: 'ok' });
  if (requestedStatus === '401') return problem(res, 401, 'Unauthorized', 'A valid Supabase Auth access token is required.');

  if (req.method === 'GET' && pathname === '/orders') {
    const limitText = url.searchParams.get('limit') ?? '50';
    const offsetText = url.searchParams.get('offset') ?? '0';
    if (!/^\d+$/.test(limitText) || !/^\d+$/.test(offsetText)) return problem(res, 400, 'Invalid pagination', 'limit and offset must be non-negative integers; limit must be from 1 to 100.');
    const limit = Number(limitText);
    const offset = Number(offsetText);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset)) return problem(res, 400, 'Invalid pagination', 'limit and offset must be non-negative integers; limit must be from 1 to 100.');
    return send(res, 200, cases.slice(offset, offset + limit));
  }

  if (req.method === 'POST' && pathname === '/orders') {
    if (requestedStatus === '413') return problem(res, 413, 'Payload too large', 'The request body must not exceed 10000 bytes.');
    let body;
    try { body = await readJson(req); } catch { return problem(res, 400, 'Invalid JSON', 'The request body must contain valid JSON.'); }
    const allowed = ['case_type_id', 'department_id', 'case_status_id', 'invalid', 'in_checklist', 'invalid_at', 'case_number', 'archive_case_number', 'description'];
    const validId = value => Number.isSafeInteger(value) && value > 0;
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !allowed.includes(key)) || !validId(body.case_type_id) || !validId(body.department_id) || !validId(body.case_status_id)) {
      return problem(res, 400, 'Invalid case', 'case_type_id, department_id and case_status_id must be positive integers.');
    }
    const created = {
      id: 3, version: 1, invalid: body.invalid ?? false, in_checklist: body.in_checklist ?? false,
      case_type_id: body.case_type_id, department_id: body.department_id, case_status_id: body.case_status_id,
      created_at: createdAt, invalid_at: body.invalid_at ?? null, case_number: body.case_number ?? null,
      archive_case_number: body.archive_case_number ?? null, description: body.description ?? null,
    };
    return send(res, 201, created);
  }

  const caseMatch = pathname.match(/^\/orders\/([^/]+)$/);
  if (req.method === 'GET' && caseMatch) {
    const rawId = caseMatch[1];
    if (!/^[1-9]\d*$/.test(rawId)) return problem(res, 400, 'Invalid case ID', 'The order ID must be a positive integer.');
    const item = cases.find(record => record.id === Number(rawId));
    if (requestedStatus === '404' || !item) return problem(res, 404, 'Case not found', 'No case was found for the supplied identifier.');
    return send(res, 200, item);
  }
  return problem(res, 404, 'Not Found', 'The requested endpoint was not found.');
});

server.on('error', error => { console.error('Test mock server error:', error.message); process.exitCode = 1; });
server.listen(PORT, '127.0.0.1', () => console.log(`Test mock server listening on 127.0.0.1:${PORT}`));
