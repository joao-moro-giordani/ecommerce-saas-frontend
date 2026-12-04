function resolveApiBaseUrl(configuredUrl) {
  const url = new URL((configuredUrl || 'http://localhost:8000/api').trim());
  const configuredPath = url.pathname.replace(/\/+$/, '');
  url.pathname = configuredPath.endsWith('/api')
    ? configuredPath
    : `${configuredPath.replace(/\/store-admin$/, '')}/api`;
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/$/, '');
}

const API_BASE_URL = import.meta.env.DEV ? '/api' : resolveApiBaseUrl(import.meta.env.VITE_API_URL);

function responseError(response, body) {
  const statusMessage = `A API respondeu com status ${response.status}.`;
  const validationMessage = body?.errors
    ? Object.values(body.errors).flat().filter(Boolean).join(' ')
    : '';
  return new Error(validationMessage || body?.message || statusMessage);
}

/** Faz uma chamada ao Laravel e interpreta envelopes JSON e erros HTTP. */
export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Confira se o backend está disponível.');
  }

  if (response.status === 204) return null;
  const text = await response.text();
  let body = null;
  if (text) {
    try { body = JSON.parse(text); }
    catch { if (response.ok) throw new Error('A API retornou uma resposta que não é JSON válido.'); }
  }
  if (!response.ok) throw responseError(response, body);
  return body;
}
