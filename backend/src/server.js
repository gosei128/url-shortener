import express from "express"
import "dotenv/config";
import routes from "./routes/index.js";
import mongoose from "mongoose"
import cookieParser from "cookie-parser";
const port = process.env.PORT || 3000;
const app = express();

app.use(express.json());
app.use(cookieParser()); 
app.use("/api", routes);


mongoose.connect(process.env.MONGODB_URI).then(()=>{
  console.log("Successfully connected to mongodb")
  app.listen(port, ()=>{
    console.log(`server is running at port ${port}`)
  })
}).catch(err => {
  console.log(`MongoDB connection error ${err}`)
  process.exit(1)
}
)
