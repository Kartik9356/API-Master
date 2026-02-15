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

// 4. Run Advanced Stress Test (Batched Load Tester)
exports.runStressTest = async (req, res) => {
  if (!req.session.userId)
    return res.status(401).json({ error: "Unauthorized" });

  const { method, url, headers = "{}", body = "{}", count = 10 } = req.body;

  // We removed the hard limit of 50! Now you can test up to 5000.
  const totalRequests = Math.min(parseInt(count), 5000);

  try {
    const parsedHeaders = JSON.parse(headers);
    const parsedBody = JSON.parse(body);

    let successCount = 0;
    let failCount = 0;
    let responseTimes = []; // Array to track the speed of every single request

    const testStartTime = Date.now();

    // --- BATCH PROCESSING LOGIC ---
    const BATCH_SIZE = 50; // Process 50 requests at a time so Node.js doesn't crash

    for (let i = 0; i < totalRequests; i += BATCH_SIZE) {
      const batchPromises = [];
      const currentBatchSize = Math.min(BATCH_SIZE, totalRequests - i);

      for (let j = 0; j < currentBatchSize; j++) {
        const reqStartTime = Date.now(); // Time individual request

        batchPromises.push(
          axios({
            method,
            url,
            headers: parsedHeaders,
            data: parsedBody,
            validateStatus: () => true, // Don't crash on 4xx/5xx errors
            timeout: 10000, // Increased timeout to 10 seconds
          })
            .then((response) => {
              // Calculate how long this specific request took
              responseTimes.push(Date.now() - reqStartTime);

              if (response.status >= 200 && response.status < 300) {
                successCount++;
              } else {
                failCount++;
              }
            })
            .catch((err) => {
              // Network error or timeout
              responseTimes.push(Date.now() - reqStartTime);
              failCount++;
            }),
        );
      }

      // Wait for this batch of 50 to finish before starting the next batch!
      await Promise.all(batchPromises);
    }

    const totalDuration = Date.now() - testStartTime;

    // --- CALCULATE ADVANCED METRICS ---
    let avgTime = 0,
      minTime = 0,
      maxTime = 0;
    if (responseTimes.length > 0) {
      avgTime = (
        responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      ).toFixed(2);
      minTime = Math.min(...responseTimes);
      maxTime = Math.max(...responseTimes);
    }

    // Send the beautiful analytics back to the UI
    res.json({
      data: {
        message: " Advanced Stress Test Complete",
        targetUrl: url,
        totalRequestsExecuted: totalRequests,
        successfulRequests: successCount,
        failedRequests: failCount,
        metrics: {
          totalTimeTakenMs: totalDuration,
          averageResponseTimeMs: avgTime,
          fastestResponseMs: minTime,
          slowestResponseMs: maxTime,
        },
      },
      status: 200,
      statusText: "OK",
      duration: totalDuration,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        error:
          "Configuration Error: Make sure your Headers and Body are valid JSON.",
      });
  }
};
