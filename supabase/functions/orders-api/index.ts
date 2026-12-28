// orders-api v2 — с исправлениями (8 FIX-точек: #2, #5, #6, #8, #9, #13, #14, #17)
// Проверка после вставки: grep -c 'FIX #' <файл>  →  8
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const jsonHeaders = {
  ...corsHeaders,
  "Content-Type": "application/json; charset=utf-8",
};

const allowedStatuses = new Set(["pending", "shipped", "delivered"]);

function problem(status: number, title: string, detail: string): Response {
  return new Response(
    JSON.stringify({
      type: `urn:orders-api:problems:${status}`,
      title,
      status,
      detail,
    }),
    { status, headers: { ...jsonHeaders, "Content-Type": "application/problem+json; charset=utf-8" } },
  );
}

function getApiKey(): string | null {
  const legacy = Deno.env.get("SUPABASE_ANON_KEY");
  if (legacy) return legacy;

  const keys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (keys) {
    try {
      const parsed = JSON.parse(keys);
      // FIX #6: принимаем .default, .anon или первое строковое значение
      const candidate =
        parsed?.default ??
        parsed?.anon ??
        Object.values(parsed ?? {}).find((v) => typeof v === "string");
      if (typeof candidate === "string") return candidate;
    } catch {
      // Некорректная конфигурация окружения обрабатывается вызывающим кодом.
    }
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const apiKey = getApiKey();
  if (!supabaseUrl || !apiKey) {
    return problem(500, "Server configuration error", "The API is missing its Supabase URL or publishable API key.");
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return problem(401, "Unauthorized", "A valid Supabase access token is required.");
  }

  // Проверяем токен через Auth; никогда не доверяем клиентскому user ID.
  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: apiKey, Authorization: authorization },
  });
  if (!authResponse.ok) {
    return problem(401, "Unauthorized", "The access token is invalid or expired.");
  }

  const user = await authResponse.json();
  if (!user?.id) {
    return problem(401, "Unauthorized", "The access token did not resolve to an authenticated user.");
  }

  const url = new URL(req.url);
  const functionPrefix = "/functions/v1/orders-api";
  const rawRoute = url.pathname.startsWith(functionPrefix)
    ? (url.pathname.slice(functionPrefix.length) || "/")
    : url.pathname;
  // FIX #8: нормализуем завершающие слэши (кроме корня)
  const route = rawRoute.length > 1 ? rawRoute.replace(/\/+$/, "") : rawRoute;

  const restHeaders = {
    apikey: apiKey,
    Authorization: authorization,
    "Content-Type": "application/json",
  };
  const restUrl = `${supabaseUrl}/rest/v1/orders`;

  if (route === "/orders" && req.method === "GET") {
    const limitText = url.searchParams.get("limit") ?? "50";
    const offsetText = url.searchParams.get("offset") ?? "0";
    // FIX #14: строгая проверка цифр до Number(), чтобы отсечь "1e2", "0x10", " 50 "
    if (!/^\d+$/.test(limitText) || !/^\d+$/.test(offsetText)) {
      return problem(400, "Invalid pagination", "limit must be an integer from 1 to 100 and offset must be a non-negative integer.");
    }
    const limit = Number(limitText);
    const offset = Number(offsetText);
    if (limit < 1 || limit > 100) {
      return problem(400, "Invalid pagination", "limit must be an integer from 1 to 100 and offset must be a non-negative integer.");
    }

    const query = new URLSearchParams({
      select: "id,status,created_at",
      order: "created_at.desc",
      limit: String(limit),
      offset: String(offset),
    });
    const response = await fetch(`${restUrl}?${query}`, { headers: restHeaders });
    if (!response.ok) {
      // FIX #17: логируем детали ошибки БД, наружу отдаём непрозрачный 500
      console.error("orders-api: GET /orders failed", response.status, await response.text());
      return problem(500, "Database error", "The order collection could not be retrieved.");
    }
    return new Response(await response.text(), { status: 200, headers: jsonHeaders });
  }

  if (route === "/orders" && req.method === "POST") {
    // FIX #13: ограничиваем размер тела до парсинга
    const contentLength = Number(req.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > 10_000) {
      return problem(413, "Payload too large", "The request body must not exceed 10000 bytes.");
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return problem(400, "Invalid JSON", "The request body must contain valid JSON.");
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return problem(400, "Invalid request body", "The request body must be a JSON object containing status.");
    }

    const keys = Object.keys(body);
    const status = (body as Record<string, unknown>).status;
    if (keys.some((key) => key !== "status") || typeof status !== "string" || !allowedStatuses.has(status)) {
      return problem(400, "Invalid order", "status is required and must be pending, shipped, or delivered. No other fields are accepted.");
    }

    const response = await fetch(`${restUrl}?select=id,status,created_at`, {
      method: "POST",
      headers: { ...restHeaders, Prefer: "return=representation" },
      body: JSON.stringify({ status }),
    });
    if (response.status === 401) {
      // FIX #5: 401 от PostgREST здесь — серверная несогласованность (токен только что проверен)
      console.error("orders-api: POST /orders got 401 from PostgREST", await response.text());
      return problem(500, "Server error", "The authentication state could not be propagated to the database.");
    }
    if (response.status === 403) {
      return problem(403, "Forbidden", "The authenticated user is not allowed to create orders.");
    }
    if (!response.ok) {
      console.error("orders-api: POST /orders failed", response.status, await response.text());
      return problem(500, "Database error", "The order could not be created.");
    }
    const rows = await response.json();
    // FIX #2: защита от пустого/неожиданного ответа PostgREST
    if (!Array.isArray(rows) || rows.length === 0) {
      console.error("orders-api: POST /orders returned no representation", JSON.stringify(rows));
      return problem(500, "Database error", "The order was created but the representation could not be read.");
    }
    return new Response(JSON.stringify(rows[0]), { status: 201, headers: jsonHeaders });
  }

  // FIX #9: для GET с нечисловым id возвращаем 400, а не 405
  const match = route.match(/^\/orders\/(\d+)$/);
  if (match && req.method === "GET") {
    const id = Number(match[1]);
    if (!Number.isSafeInteger(id) || id < 1) {
      return problem(400, "Invalid order ID", "The order ID must be a positive integer.");
    }
    const query = new URLSearchParams({
      select: "id,status,created_at",
      id: `eq.${id}`,
      limit: "1",
    });
    const response = await fetch(`${restUrl}?${query}`, { headers: restHeaders });
    if (!response.ok) {
      console.error("orders-api: GET /orders/:id failed", response.status, await response.text());
      return problem(500, "Database error", "The requested order could not be retrieved.");
    }
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.length) {
      return problem(404, "Order not found", `No order was found for ID ${id}.`);
    }
    return new Response(JSON.stringify(rows[0]), { status: 200, headers: jsonHeaders });
  }

  // GET на /orders/<нечисловой id> → 400 (раньше было 405)
  if (req.method === "GET" && /^\/orders\/[^/]+$/.test(route)) {
    return problem(400, "Invalid order ID", "The order ID must be a positive integer.");
  }

  // Остальные методы на существующих путях → 405
  if (route === "/orders" || /^\/orders\/[^/]+$/.test(route)) {
    return problem(405, "Method not allowed", "This HTTP method is not supported for the requested resource.");
  }
  return problem(404, "Not found", "The requested API route does not exist.");
});
