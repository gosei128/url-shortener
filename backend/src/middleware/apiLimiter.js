import limiter from "express-rate-limit";
import { RateLimiterMemory } from "rate-limiter-flexible";

export const authLimiter = limiter({
  windowMs: 1 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX ?? 5),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: " Too many request, try again later." },
});

export const urlLimiter = limiter({
  windowMs: 1 * 60 * 1000,
  max: Number(process.env.URL_RATE_LIMIT_MAX ?? 6),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many request, try again later." },
});

const slidingLimiterStore = new RateLimiterMemory({
  points: Number(process.env.RATE_LIMIT_MAX ?? 3),
  duration: 60,
});

export const slidingLimiter = async (req, res, next) => {
  const key = req.user?._id?.toString() || req.ip;

  try {
    const result = await slidingLimiterStore.consume(key);

    res.set("RateLimit-Limit", "3");
    res.set("RateLimit-Remaining", String(result.remainingPoints));
    res.set("RateLimit-Reset", String(Math.ceil(result.msBeforeNext / 1000)));

    return next();
  } catch (rejRes) {
    if (rejRes instanceof Error) {
      return next(rejRes);
    }

    const retryAfter = Math.ceil(rejRes.msBeforeNext / 1000) || 1;
    res.set("Retry-After", String(retryAfter));

    return res.status(429).json({
      success: false,
      message: "Too many requests, try again later.",
    });
  }
};
