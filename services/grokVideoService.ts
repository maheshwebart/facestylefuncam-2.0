export interface PhotoToVideoRequest {
  imageFile: File;
  prompt?: string;
  apiKey?: string | null;
  baseUrl?: string | null;
  durationSeconds?: number;
}

export interface PhotoToVideoResponse {
  videoUrl: string;
  jobId?: string;
  raw?: unknown;
}

// Prefer explicit env overrides; fall back to the current x.ai video endpoint.
const defaultBaseUrl =
  (import.meta as any).env?.VITE_GROK_VIDEO_URL ??
  (import.meta as any).env?.XAI_VIDEO_URL ??
  'http://localhost:8787/video';

const resolveEndpoint = (baseUrl?: string | null): string => {
  const candidate = (baseUrl ?? defaultBaseUrl ?? '').trim();
  if (!candidate) {
    throw new Error('Missing Grok video endpoint. Enter a full https:// URL or leave blank to use the default.');
  }
  if (!/^https?:\/\//i.test(candidate)) {
    const fallback = (defaultBaseUrl ?? '').trim();
    if (fallback && /^https?:\/\//i.test(fallback)) {
      return fallback;
    }
    throw new Error('Invalid Grok video endpoint. Use a full https:// URL.');
  }
  return candidate;
};

export const createPhotoToVideo = async ({
  imageFile,
  prompt,
  apiKey,
  baseUrl,
  durationSeconds = 6,
}: PhotoToVideoRequest): Promise<PhotoToVideoResponse> => {
  const envApiKey = (import.meta as any).env?.VITE_GROK_API_KEY ?? (import.meta as any).env?.XAI_API_KEY ?? '';
  const resolvedApiKey = apiKey ?? envApiKey;
  if (!resolvedApiKey) {
    throw new Error('Missing Grok API key. Enter it on the Photo to Video page.');
  }
  const endpoint = resolveEndpoint(baseUrl);

  const formData = new FormData();
  formData.append('image', imageFile);
  formData.append('duration', String(durationSeconds));
  if (prompt) {
    formData.append('prompt', prompt);
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resolvedApiKey}`,
      },
      body: formData,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown network error';
    throw new Error(`Failed to reach Grok video API. Check your endpoint or CORS settings. (${message})`);
  }

  const contentType = response.headers.get('content-type') || '';
  const parsedBody = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '');

  if (!response.ok) {
    const errorMessage =
      typeof parsedBody === 'string'
        ? parsedBody
        : parsedBody?.error?.message || parsedBody?.message || `Request failed with status ${response.status}`;
    throw new Error(errorMessage || 'Failed to create video.');
  }

  const data = typeof parsedBody === 'string' ? {} : parsedBody ?? {};
  return {
    videoUrl: data.videoUrl ?? data.url ?? '',
    jobId: data.jobId ?? data.id,
    raw: data,
  };
};
