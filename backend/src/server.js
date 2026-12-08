import "dotenv/config";
import mongoose from "mongoose";
const port = process.env.PORT || 3000;
import app from "./app.js";

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Successfully connected to mongodb");
    app.listen(port, () => {
      console.log(`server is running at port ${port}`);
    });
  })
  .catch((err) => {
    console.log(`MongoDB connection error ${err}`);
    process.exit(1);
  });
