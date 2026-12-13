import { ApiError } from './api-error';

/** What every openapi-fetch call returns. */
type FetchResult<T> = { data?: T; error?: unknown; response: Response };

/**
 * Turns an openapi-fetch result into its data, or throws an ApiError, so TanStack Query
 * sees failures as errors:  queryFn: () => unwrap(api.GET('/health'))
 * A network failure (fetch rejects) becomes ApiError status 0.
 */
export async function unwrap<T>(call: Promise<FetchResult<T>>): Promise<T> {
  let result: FetchResult<T>;
  try {
    result = await call;
  } catch {
    throw new ApiError(0);
  }
  if (!result.response.ok || result.error !== undefined) {
    throw ApiError.fromResponse(result.response, result.error);
  }
  return result.data as T;
}
