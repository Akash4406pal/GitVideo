import rateLimit from "express-rate-limit";

/**
 * Standard response generator for rate limit exhaustion
 */
function createRateLimitHandler(message: string) {
  return (_req: any, res: any) => {
    res.status(429).json({
      error: "TooManyRequests",
      message,
    });
  };
}

/**
 * Global API rate limit: Max 100 requests per 15 minutes per client
 */
export const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 150,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: createRateLimitHandler("Too many requests from this IP. Please try again after 15 minutes."),
});

/**
 * Video Rendering & Pipeline Run Limiter:
 * Heavy compute operations restricted to 5 per 10 minutes
 */
export const pipelineRunLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 6,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: createRateLimitHandler("Video generation limit exceeded. Please wait 10 minutes before starting another render job."),
});

/**
 * LLM Chat Limiter:
 * Prevents draining of external AI credits (BharatCode API)
 */
export const llmChatLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: createRateLimitHandler("AI query rate limit reached. Please wait 5 minutes before asking more questions."),
});

/**
 * Auth & User Sync Limiter:
 * Prevents account enumeration and database spamming
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: createRateLimitHandler("Too many authentication attempts. Please try again later."),
});
