import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.route.js";
import scoreRoutes from "./routes/score.route.js";
import adminRoutes from "./routes/admin.route.js";
import judgeRoutes from "./routes/judge.route.js";
import resultRoutes from "./routes/result.route.js";

const app = express();

const port = process.env.PORT || 3000;
const URL = process.env.FRONTEND_URL;
const mongoUrl = process.env.MONGO_URL;

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: URL,
    credentials: true,
  })
);

app.get("/", (req, res) => {
  res.status(200).json({
    message: "Yogankan API is running",
    success: true,
  });
});

app.use("/auth", authRoutes);
app.use("/scores", scoreRoutes);
app.use("/results", resultRoutes);
app.use("/admin", adminRoutes);
app.use("/judge", judgeRoutes);

const startServer = async () => {
  try {
    await mongoose.connect(mongoUrl);

    console.log("MongoDB connected successfully");

    app.listen(port, "0.0.0.0", () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();