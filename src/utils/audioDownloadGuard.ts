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
