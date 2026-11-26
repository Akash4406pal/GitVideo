/**
 * Custom Error Class for Frontend API Failures
 */
export class ApiClientError extends Error {
  public readonly status: number;
  public readonly data?: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.data = data;
  }
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

/**
 * Standard typed HTTP client with automatic timeout, error normalization,
 * and JSON parsing.
 */
export async function apiRequest<T>(
  url: string,
  options: RequestOptions = {}
): Promise<T> {
  const { timeoutMs = 15000, ...fetchOptions } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers: {
        "Content-Type": "application/json",
        ...(fetchOptions.headers || {}),
      },
      signal: options.signal || controller.signal,
    });

    clearTimeout(timeoutId);

    let data: any = null;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      try {
        data = await response.json();
      } catch {
        // empty or invalid JSON
      }
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      const errorMessage =
        (data && typeof data === "object" && (data.error?.message || data.message || data.error)) ||
        `Request failed with status ${response.status}`;
      throw new ApiClientError(errorMessage, response.status, data);
    }

    return data as T;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === "AbortError") {
      throw new ApiClientError(`Request timeout after ${timeoutMs}ms`, 408);
    }
    if (error instanceof ApiClientError) {
      throw error;
    }
    throw new ApiClientError(error.message || "Network request failed", 0, error);
  }
}
