const History = require("../models/History");
const axios = require("axios");

exports.getDashboard = async (req, res) => {
  if (!req.session.userId) return res.redirect("/login");
  const history = await History.find({ user: req.session.userId })
    .sort({ date: -1 })
    .limit(10);
  res.render("index", { user: req.session.user, history });
};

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
