import { NextResponse } from "next/server";

export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
}

/** Read a JSON body with a hard size cap so oversized payloads are rejected before parsing. */
export async function readJson(req: Request, maxBytes: number): Promise<{ ok: true; data: unknown } | { ok: false; status: number; message: string }> {
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > maxBytes) return { ok: false, status: 413, message: "Request is too large." };
  const text = await req.text();
  if (text.length > maxBytes) return { ok: false, status: 413, message: "Request is too large." };
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, message: "Request body must be JSON." };
  }
}
