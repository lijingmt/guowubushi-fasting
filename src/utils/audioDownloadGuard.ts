export const FORBIDDEN_AUDIO_CONTENT_TYPES = new Set<string>([
  'text/html',
  'application/xhtml+xml',
  'text/plain',
  'text/xml',
  'application/xml',
  'application/json',
  'text/javascript',
  'application/javascript',
]);

export const DEFAULT_MAX_JSON_RESPONSE_BYTES = 8 * 1024 * 1024;
export const FORBIDDEN_JSON_CONTENT_TYPES = new Set<string>([
  'text/html',
  'application/xhtml+xml',
  'text/xml',
  'application/xml',
]);

/**
 * Rejects captive-portal HTML/XML/binary media responses and oversized payloads
 * before calling response.json() on any network endpoint.
 */
export function isAcceptableJsonResponseHeaders(
  headers?: { get: (name: string) => string | null } | Record<string, string> | null,
  maxBytes = DEFAULT_MAX_JSON_RESPONSE_BYTES
): boolean {
  if (!headers || typeof headers !== 'object') {
    return true;
  }
  const readHeader = (targetKey: string): string | undefined => {
    if ('get' in headers && typeof headers.get === 'function') {
      const val = headers.get(targetKey);
      return typeof val === 'string' && val.trim().length > 0 ? val : undefined;
    }
    const record = headers as Record<string, string>;
    for (const key of Object.keys(record)) {
      if (key.toLowerCase() === targetKey) {
        const value = record[key];
        if (typeof value === 'string' && value.trim().length > 0) {
          return value;
        }
        break;
      }
    }
    return undefined;
  };

  const rawContentType = readHeader('content-type');
  if (rawContentType) {
    const mime = rawContentType.split(';')[0].trim().toLowerCase();
    if (
      mime &&
      (FORBIDDEN_JSON_CONTENT_TYPES.has(mime) ||
        mime.startsWith('image/') ||
        mime.startsWith('audio/') ||
        mime.startsWith('video/'))
    ) {
      return false;
    }
  }

  const rawContentLength = readHeader('content-length');
  if (rawContentLength) {
    const len = Number(rawContentLength.trim());
    if (Number.isFinite(len) && len > maxBytes) {
      return false;
    }
  }

  return true;
}

/**
 * Rejects captive-portal HTML/text/JSON responses so corrupted web payloads are never
 * promoted into the permanent offline audio cache.
 */
export function isAcceptableAudioDownloadHeaders(
  headers?: Record<string, string> | null
): boolean {
  if (!headers || typeof headers !== 'object') {
    return true;
  }
  let rawContentType: string | undefined;
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === 'content-type') {
      const value = headers[key];
      if (typeof value === 'string' && value.trim().length > 0) {
        rawContentType = value;
      }
      break;
    }
  }
  if (!rawContentType) {
    return true;
  }
  const mime = rawContentType.split(';')[0].trim().toLowerCase();
  if (!mime) {
    return true;
  }
  if (FORBIDDEN_AUDIO_CONTENT_TYPES.has(mime) || mime.startsWith('text/')) {
    return false;
  }
  return true;
}

/**
 * Returns true when an audio source points to a local cached filesystem URI rather
 * than a bundled numeric asset or remote HTTPS stream.
 */
export function isLocalFileUri(source: unknown): source is { uri: string } {
  if (!source || typeof source !== 'object') {
    return false;
  }
  const uri = (source as { uri?: unknown }).uri;
  return typeof uri === 'string' && (uri.startsWith('file://') || uri.startsWith('/'));
}
