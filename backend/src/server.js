import express from "express"
import "dotenv/config";
import routes from "./routes/index.js";
const port = process.env.PORT || 3000;
const app = express();

app.use(express.json());

app.use("/api", routes);

app.listen(port, () => {
  console.log(`server is running at port ${port}`);
});
