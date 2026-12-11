import express from 'express'
import ExcelJS from "exceljs";
import cors from 'cors'
import dotenv from 'dotenv'
import authMiddleware from './middleware/authmiddleware.js'
import mongoose from 'mongoose'
import { json2csv } from 'json-2-csv'
import { Score } from './models/Score.js'
const app = express()
const port = 3000
import authRoutes from "./routes/auth.route.js"
import cookieParser from "cookie-parser";
import scoreRoutes from "./routes/score.route.js";
import adminRoutes from "./routes/admin.route.js";
import judgeRoutes from "./routes/judge.route.js";
import resultRoutes from "./routes/result.route.js";
const URL = process.env.FRONTEND_URL
app.use(cookieParser());
app.use(cors({
  origin: URL,
  credentials: true
}));
dotenv.config()
const mongoUrl = process.env.MONGO_URL

await mongoose.connect(mongoUrl)

app.use(express.json())
app.use("/auth", authRoutes)
app.use('/scores', scoreRoutes);
app.use('/results', resultRoutes);
app.use('/admin', adminRoutes);
app.use('/judge', judgeRoutes);

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
