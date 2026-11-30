import { Router } from "express";
import shortenRoute from "./shortenRoute.js";
import authRoute from "./authRoute.js"
const router = Router();

router.get("/health", (req, res) => {
  res.json({ success: true, message: "OK" });
});

router.use("/shorten", shortenRoute);
router.use("/auth", authRoute)

export default router;
