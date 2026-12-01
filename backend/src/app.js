const express = require("express");
const cors = require("cors");
const apiV1Routes = require("./routes");
const { notFoundHandler, errorHandler } = require("./middlewares/errorMiddleware");

const app = express();

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
  : ["http://localhost:5173", "http://localhost:3000"];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} tidak diizinkan oleh CORS.`));
    },
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend Maharani POS & Konsinyasi (Tim A26-CS097) berjalan.",
    api_base: "/api/v1",
  });
});

app.use("/api/v1", apiV1Routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;