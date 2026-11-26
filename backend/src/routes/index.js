import { Router } from "express";
import shortenRoute from "./shortenRoute.js";
const router = Router();

router.get("/health", (req, res) => {
  res.json({ success: true, message: "OK" });
});

router.use("/shorten", shortenRoute);

export default router;
