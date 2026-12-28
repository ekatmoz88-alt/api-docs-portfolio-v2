/**
 * Local Postman mock for the three-route LEGACY_ENTITY adapter.
 * All sample records are synthetic.
 */
const http = require('http');
const PORT = process.env.PORT || 4010;
const createdAt = '2026-11-07T10:30:00Z';
const cases = [
  { id: 1, version: 1, invalid: false, in_checklist: false, case_type_id: 2, department_id: 7, case_status_id: 3, created_at: createdAt, invalid_at: null, case_number: 'CASE-001', archive_case_number: null, description: 'Synthetic demonstration case' },
  { id: 2, version: 1, invalid: false, in_checklist: true, case_type_id: 4, department_id: 7, case_status_id: 5, created_at: createdAt, invalid_at: null, case_number: 'CASE-002', archive_case_number: null, description: 'Synthetic demonstration case' },
];

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}
function problem(res, status, title, detail) {
  return send(res, status, { type: `urn:orders-api:problems:${status}`, title, status, detail });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const path = url.pathname;
  const forced = req.headers['x-mock-response-code'];
  if (forced === '401') return problem(res, 401, 'Unauthorized', 'A valid Supabase Auth access token is required.');

  if (req.method === 'GET' && path === '/orders') {
    const limitText = url.searchParams.get('limit') ?? '50';
    const offsetText = url.searchParams.get('offset') ?? '0';
    if (!/^\d+$/.test(limitText) || !/^\d+$/.test(offsetText)) return problem(res, 400, 'Invalid pagination', 'limit and offset must be non-negative integers; limit must be from 1 to 100.');
    const limit = Number(limitText), offset = Number(offsetText);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset)) return problem(res, 400, 'Invalid pagination', 'limit and offset must be non-negative integers; limit must be from 1 to 100.');
    return send(res, 200, cases.slice(offset, offset + limit));
  }

  if (req.method === 'POST' && path === '/orders') {
    if (forced === '413') return problem(res, 413, 'Payload too large', 'The request body must not exceed 10000 bytes.');
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      let input;
      try { input = JSON.parse(body); } catch { return problem(res, 400, 'Invalid JSON', 'The request body must contain valid JSON.'); }
      const allowed = ['case_type_id', 'department_id', 'case_status_id', 'invalid', 'in_checklist', 'invalid_at', 'case_number', 'archive_case_number', 'description'];
      const validId = value => Number.isSafeInteger(value) && value > 0;
      if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !allowed.includes(key)) || !validId(input.case_type_id) || !validId(input.department_id) || !validId(input.case_status_id)) {
        return problem(res, 400, 'Invalid case', 'case_type_id, department_id and case_status_id must be positive integers.');
      }
      return send(res, 201, { id: 3, version: 1, invalid: input.invalid ?? false, in_checklist: input.in_checklist ?? false, case_type_id: input.case_type_id, department_id: input.department_id, case_status_id: input.case_status_id, created_at: createdAt, invalid_at: input.invalid_at ?? null, case_number: input.case_number ?? null, archive_case_number: input.archive_case_number ?? null, description: input.description ?? null });
    });
    return;
  }

  const match = path.match(/^\/orders\/([^/]+)$/);
  if (req.method === 'GET' && match) {
    if (!/^[1-9]\d*$/.test(match[1])) return problem(res, 400, 'Invalid case ID', 'The order ID must be a positive integer.');
    const record = cases.find(item => item.id === Number(match[1]));
    if (forced === '404' || !record) return problem(res, 404, 'Case not found', 'No case was found for the supplied identifier.');
    return send(res, 200, record);
  }
  return problem(res, 404, 'Not found', 'The requested API route does not exist.');
});
server.listen(PORT);
