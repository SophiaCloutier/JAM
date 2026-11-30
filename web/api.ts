import { copy } from './copy';
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T = Record<string, unknown>>(path: string, body: object = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(copy.errors.offline, 0);
  }
  const data = await response.json();
  if (!response.ok || data.error) {
    const code = typeof data.error === 'string' ? data.error : (data.error?.code ?? data.code);
    throw new ApiError(
      copy.errors[code] ?? data.detail ?? copy.errors.generic,
      response.status,
    );
  }
  return data as T;
}
