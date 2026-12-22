import express from "express";
import "dotenv/config";
import helmet from "helmet";
import cors from "cors";
import routes from "./routes/index.js";
import cookieParser from "cookie-parser";
import { checkUser } from "./middleware/authMiddleware.js";
const app = express();

const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
  : ["http://localhost:5173", "http://localhost:3000"];

app.use(helmet());
app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());
app.use(checkUser);
app.use("/api", routes);

export default app;
