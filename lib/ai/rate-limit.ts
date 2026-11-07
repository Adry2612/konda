const buckets = new Map<string, number[]>();

export type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

export const AI_RATE_LIMIT: RateLimitOptions = {
  limit: 20,
  windowMs: 60_000,
};

export function consumeAiRequest(
  key: string,
  options: RateLimitOptions = AI_RATE_LIMIT,
  now: number = Date.now(),
): boolean {
  const windowStart = now - options.windowMs;
  const recent = (buckets.get(key) ?? []).filter(
    (timestamp) => timestamp > windowStart,
  );

  if (recent.length >= options.limit) {
    buckets.set(key, recent);
    return false;
  }

  recent.push(now);
  buckets.set(key, recent);

  return true;
}

/** Solo para pruebas. */
export function resetAiRateLimits(): void {
  buckets.clear();
}
