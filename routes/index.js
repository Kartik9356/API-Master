const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const apiController = require("../controllers/apiController");

// Dashboard Route
router.get("/", apiController.getDashboard);

// Auth Routes
router.get("/login", authController.getLogin);
router.post("/login", authController.postLogin);
router.get("/register", authController.getRegister);
router.post("/register", authController.postRegister);
router.get("/logout", authController.logout);

// API Testing Route (The Proxy)
router.post("/api/send-request", apiController.sendApiRequest);

// NEW: Save to Collection Route
router.post("/api/collections/save", apiController.saveToCollection);

router.get("/docs/:id", apiController.getCollectionDocs);

router.post("/api/stress-test", apiController.runStressTest);

module.exports = router;
