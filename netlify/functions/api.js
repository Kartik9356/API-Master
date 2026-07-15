const serverless = require("serverless-http");
const app = require("../../app"); // Imports your updated app.js

module.exports.handler = serverless(app);