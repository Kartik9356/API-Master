require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const path = require("path"); // ADDED: needed for views path
const routes = require("./routes/index"); 

const app = express();

// Database Connection
mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/api_master")
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json()); // Crucial for parsing JSON bodies
app.use(express.static("public"));
app.use(
  session({
    secret: "super_secret_key",
    resave: false,
    saveUninitialized: false,
  }),
);

app.set("view engine", "ejs");

// Use the routes
app.use("/", routes);

app.set("views", path.join(process.cwd(), "views"));

// Start Server
const PORT = process.env.PORT || 5000;
// app.listen(PORT, () =>
//   console.log(`API Master MVC Server running on http://localhost:${PORT}`),
// );

module.exports = app;