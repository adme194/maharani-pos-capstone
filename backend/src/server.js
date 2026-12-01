require("dotenv").config();
const app = require("./app");

const PORT = process.env.PORT || 5000;

if (!process.env.DATABASE_URL) {
  console.error("FATAL: DATABASE_URL belum diatur di file .env");
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET belum diatur di file .env");
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`Server Maharani POS berjalan di http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/v1/health`);
});