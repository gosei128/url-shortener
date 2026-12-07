import limiter from "express-rate-limit"

export const authLimiter = limiter({
    windowMs: 1 * 60 * 1000,
    max: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {error:" Too many request, try again later."}
})


export const urlLimiter = limiter({
    windowMs: 1 * 60 * 1000,
    max: 6,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {error: "Too many request, try again later."}
})


