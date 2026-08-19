import express from "express";
import travelRouter from "./routes/travel.js";
import "dotenv/config";
import cors from "cors";
const app = express();
const port = process.env.PORT;
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.listen(port, () => {
  console.log(`Example app listening at http://localhost:${port}`);
});

app.use("/api/travel", travelRouter);
