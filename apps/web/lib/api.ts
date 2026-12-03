const getBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    // In browser: relative URL leverages Next.js proxy rewrite
    return '';
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
};

export async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const base = getBaseUrl();
  const url = `${base}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
  });

  if (!response.ok) {
    let errorData: { error?: { message?: string; code?: string } } = {};
    try {
      errorData = await response.json();
    } catch {}
    throw new Error(errorData.error?.message || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export function getEventSource(endpoint: string): EventSource {
  const base = getBaseUrl();
  const url = `${base}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  return new EventSource(url, { withCredentials: true });
}
