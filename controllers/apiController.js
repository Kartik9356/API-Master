const History = require("../models/History");
const Collection = require("../models/Collection"); // <-- NEW
const axios = require("axios");

// 1. Load Dashboard
exports.getDashboard = async (req, res) => {
  if (!req.session.userId) return res.redirect("/login");

  // Fetch History
  const history = await History.find({ user: req.session.userId })
    .sort({ date: -1 })
    .limit(10);

  // Fetch Collections <-- NEW
  const collections = await Collection.find({ user: req.session.userId }).sort({
    name: 1,
  });

  // Send both to the UI
  res.render("index", { user: req.session.user, history, collections });
};

// 2. The API Proxy Server
exports.sendApiRequest = async (req, res) => {
  if (!req.session.userId)
    return res.status(401).json({ error: "Unauthorized" });

  const { method, url, headers = "{}", body = "{}" } = req.body;

  try {
    const startTime = Date.now();

    const response = await axios({
      method,
      url,
      headers: JSON.parse(headers),
      data: JSON.parse(body),
      validateStatus: () => true,
    });

    const duration = Date.now() - startTime;

    // Save History
    await History.create({
      user: req.session.userId,
      method,
      url,
      status: response.status,
    });

    res.json({
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      data: response.data,
      duration,
    });
  } catch (error) {
    res.json({ error: error.message });
  }
};

// 3. Save Request to Collection <-- NEW
exports.saveToCollection = async (req, res) => {
  if (!req.session.userId)
    return res.status(401).json({ error: "Unauthorized" });

  const { collectionName, requestName, method, url, headers, body } = req.body;

  try {
    // Find the collection, or create it if it doesn't exist
    let collection = await Collection.findOne({
      name: collectionName,
      user: req.session.userId,
    });

    if (!collection) {
      collection = new Collection({
        name: collectionName,
        user: req.session.userId,
        requests: [],
      });
    }

    // Add the new request to the array
    collection.requests.push({
      requestName,
      method,
      url,
      headers,
      body,
    });

    await collection.save();
    res.json({ success: true, message: "Request saved to collection!" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to save collection" });
  }
};

// 5. Generate Public API Documentation
exports.getCollectionDocs = async (req, res) => {
  try {
    // Fetch the collection by the ID in the URL and get the creator's username
    const collection = await Collection.findById(req.params.id).populate(
      "user",
      "username",
    );

    if (!collection) {
      return res.status(404).send("Collection not found");
    }

    // Render the new documentation webpage
    res.render("docs", { collection });
  } catch (error) {
    console.error(error);
    res.status(500).send("Server Error generating documentation");
  }
};
