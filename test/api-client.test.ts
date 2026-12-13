import { expect, test } from 'bun:test';
import { api } from '../src/lib/api-client';

test('startMCQDiagnostic ignores a click event passed as the tag', async () => {
  const realFetch = globalThis.fetch;
  let body: unknown;
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    body = init?.body;
    return Response.json({});
  }) as typeof fetch;
  try {
    const event: Record<string, unknown> = {};
    event.self = event; // circular, like a DOM event holding a React fiber
    await api.startMCQDiagnostic(event as unknown as string);
    expect(body).toBe('{}');
  } finally {
    globalThis.fetch = realFetch;
  }
});
