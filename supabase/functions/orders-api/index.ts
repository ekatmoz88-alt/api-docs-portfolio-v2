// /orders is the public REST name for the adapted Legacy Domain LEGACY_ENTITY resource.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const jsonHeaders = {
  ...corsHeaders,
  "Content-Type": "application/json; charset=utf-8",
};

const caseFields = "id,version,invalid,in_checklist,case_type_id,department_id,case_status_id,created_at,invalid_at,case_number,archive_case_number,description";
const positiveInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

function problem(status: number, title: string, detail: string): Response {
  return new Response(
    JSON.stringify({ type: `urn:orders-api:problems:${status}`, title, status, detail }),
    { status, headers: { ...jsonHeaders, "Content-Type": "application/problem+json; charset=utf-8" } },
  );
}

function getApiKey(): string | null {
  return Deno.env.get("SUPABASE_ANON_KEY") ?? null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const apiKey = getApiKey();
  if (!supabaseUrl || !apiKey) {
    return problem(500, "Server configuration error", "The API is missing its Supabase URL or publishable API key.");
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return problem(401, "Unauthorized", "A valid Supabase access token is required.");
  }

  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: apiKey, Authorization: authorization },
  });
  if (!authResponse.ok) return problem(401, "Unauthorized", "The access token is invalid or expired.");
  const user = await authResponse.json();
  if (!user?.id) return problem(401, "Unauthorized", "The access token did not resolve to an authenticated user.");

  const url = new URL(req.url);
  let rawRoute = url.pathname;
  for (const prefix of ["/functions/v1/orders-api", "/orders-api"]) {
    if (rawRoute === prefix) { rawRoute = "/"; break; }
    if (rawRoute.startsWith(`${prefix}/`)) { rawRoute = rawRoute.slice(prefix.length); break; }
  }
  const route = rawRoute.replace(/\/+$/, "") || "/";
  const restUrl = `${supabaseUrl}/rest/v1/cases`;
  const restHeaders = { apikey: apiKey, Authorization: authorization, "Content-Type": "application/json" };

  if (route === "/orders" && req.method === "GET") {
    const limitText = url.searchParams.get("limit") ?? "50";
    const offsetText = url.searchParams.get("offset") ?? "0";
    if (!/^\d+$/.test(limitText) || !/^\d+$/.test(offsetText)) {
      return problem(400, "Invalid pagination", "limit must be an integer from 1 to 100 and offset must be a non-negative integer.");
    }
    const limit = Number(limitText);
    const offset = Number(offsetText);
    if (limit < 1 || limit > 100 || !Number.isSafeInteger(offset)) {
      return problem(400, "Invalid pagination", "limit must be an integer from 1 to 100 and offset must be a non-negative integer.");
    }
    const query = new URLSearchParams({ select: caseFields, order: "created_at.desc", limit: String(limit), offset: String(offset) });
    const response = await fetch(`${restUrl}?${query}`, { headers: restHeaders });
    if (!response.ok) {
      console.error("orders-api: GET /orders failed", response.status, await response.text());
      return problem(500, "Database error", "The case collection could not be retrieved.");
    }
    return new Response(await response.text(), { status: 200, headers: jsonHeaders });
  }

  if (route === "/orders" && req.method === "POST") {
    let rawBody: string;
    try { rawBody = await req.text(); } catch {
      return problem(400, "Invalid request body", "The request body could not be read.");
    }
    if (new TextEncoder().encode(rawBody).length > 10_000) {
      return problem(413, "Payload too large", "The request body must not exceed 10000 bytes.");
    }
    let body: unknown;
    try { body = JSON.parse(rawBody); } catch {
      return problem(400, "Invalid JSON", "The request body must contain valid JSON.");
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return problem(400, "Invalid request body", "The request body must be a JSON object.");
    }
    const input = body as Record<string, unknown>;
    const allowed = new Set(["case_type_id", "department_id", "case_status_id", "invalid", "in_checklist", "invalid_at", "case_number", "archive_case_number", "description"]);
    if (Object.keys(input).some((key) => !allowed.has(key)) ||
      !positiveInteger(input.case_type_id) || !positiveInteger(input.department_id) || !positiveInteger(input.case_status_id) ||
      (input.invalid !== undefined && typeof input.invalid !== "boolean") ||
      (input.in_checklist !== undefined && typeof input.in_checklist !== "boolean") ||
      (input.invalid_at !== undefined && input.invalid_at !== null && (typeof input.invalid_at !== "string" || Number.isNaN(Date.parse(input.invalid_at)))) ||
      (input.case_number !== undefined && input.case_number !== null && (typeof input.case_number !== "string" || input.case_number.length > 100)) ||
      (input.archive_case_number !== undefined && input.archive_case_number !== null && (typeof input.archive_case_number !== "string" || input.archive_case_number.length > 100)) ||
      (input.description !== undefined && input.description !== null && (typeof input.description !== "string" || input.description.length > 4000))) {
      return problem(400, "Invalid case", "case_type_id, department_id and case_status_id must be positive integers. Optional fields must match the documented types and lengths.");
    }

    const response = await fetch(`${restUrl}?select=${caseFields}`, {
      method: "POST",
      headers: { ...restHeaders, Prefer: "return=representation" },
      body: JSON.stringify(input),
    });
    if (response.status === 401) {
      console.error("orders-api: POST /orders got 401 from PostgREST", await response.text());
      return problem(500, "Server error", "The authentication state could not be propagated to the database.");
    }
    if (response.status === 403) return problem(403, "Forbidden", "The authenticated user is not allowed to create cases.");
    if (!response.ok) {
      console.error("orders-api: POST /orders failed", response.status, await response.text());
      return problem(500, "Database error", "The case could not be created.");
    }
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      console.error("orders-api: POST /orders returned no representation", JSON.stringify(rows));
      return problem(500, "Database error", "The case was created but its representation could not be read.");
    }
    return new Response(JSON.stringify(rows[0]), { status: 201, headers: jsonHeaders });
  }

  const match = route.match(/^\/orders\/(\d+)$/);
  if (match && req.method === "GET") {
    const id = Number(match[1]);
    if (!Number.isSafeInteger(id) || id < 1) return problem(400, "Invalid case ID", "The order ID must be a positive integer.");
    const query = new URLSearchParams({ select: caseFields, id: `eq.${id}`, limit: "1" });
    const response = await fetch(`${restUrl}?${query}`, { headers: restHeaders });
    if (!response.ok) {
      console.error("orders-api: GET /orders/:id failed", response.status, await response.text());
      return problem(500, "Database error", "The requested case could not be retrieved.");
    }
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.length) return problem(404, "Case not found", `No case was found for ID ${id}.`);
    return new Response(JSON.stringify(rows[0]), { status: 200, headers: jsonHeaders });
  }

  if (req.method === "GET" && /^\/orders\/[^/]+$/.test(route)) {
    return problem(400, "Invalid case ID", "The order ID must be a positive integer.");
  }
  if (route === "/orders" || /^\/orders\/[^/]+$/.test(route)) {
    return problem(405, "Method not allowed", "This HTTP method is not supported for the requested resource.");
  }
  return problem(404, "Not found", "The requested API route does not exist.");
});
