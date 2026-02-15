const mongoose = require("mongoose");

const CollectionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  name: {
    type: String,
    required: true,
  }, // e.g., "Auth APIs", "Product APIs"
  requests: [
    {
      requestName: String, // e.g., "Login User"
      method: String,
      url: String,
      headers: String,
      body: String,
      date: { type: Date, default: Date.now },
    },
  ],
});

module.exports = mongoose.model("Collection", CollectionSchema);
