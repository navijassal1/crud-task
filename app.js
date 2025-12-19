//  SERVER SETUP
// --------------------------------------------------------------------

// External modules
require("dotenv").config(); // Load environment variables
const express = require("express"); // Express framework
const fileUpload = require("express-fileupload"); // Handle file uploads
const cookieParser = require("cookie-parser"); // Parse cookies
const startJobs = require("./jobs/index-jobs");

// Internal modules
const db = require("./config/config"); // Database connection
const { errorHandler } = require("./middleware/error-handling"); // Global error handler

// Routers
const userRouter = require("./router/user-router"); // User-related routes
const categoryRouter = require("./router/category-router"); // Category routes
const subCategoryRouter = require("./router/sub-category-router"); // Sub-category routes

// Initialize Express app
const app = express();
const PORT = process.env.PORT;

//  DATABASE CONNECTION
db.sequelize
  .authenticate()
  .then(() => console.log("Database Connected successfully"))
  .catch(() => console.log("Database not Connected"));

//  MIDDLEWARES
app.use(express.json()); // Parse JSON request body
app.use(cookieParser()); // Parse cookies from requests
app.use(express.static("public")); // Serve static files
app.use(
  fileUpload({
    limits: { fileSize: 5 * 1024 * 1024 }, // Max file size: 5 MB
  })
);

//  ROUTES
app.use("/users", userRouter); // User-related routes (signup, login, profile)
app.use("/api", categoryRouter); // Category routes
app.use("/api", subCategoryRouter); // Sub-category routes

//  GLOBAL ERROR HANDLER
app.use(errorHandler);

//  START SERVER
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  startJobs()
});
