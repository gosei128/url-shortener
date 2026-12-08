import express from "express";
import "dotenv/config";
import routes from "./routes/index.js";
import cookieParser from "cookie-parser";

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use("/api", routes);

export default app;
