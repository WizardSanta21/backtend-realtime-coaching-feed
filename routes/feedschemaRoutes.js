const express = require("express");
const Feed = require("../models/feedschema");
const redisClient = require("../config_fl/redis");

const router = express.Router();

module.exports = (io) => {

  // GET FEED
  router.get("/", async (req, res) => {
    try {
      const cacheData = await redisClient.get("feeds");

      if (cacheData) {
        return res.json(JSON.parse(cacheData));
      }

      const feeds = await Feed.find().sort({ createdAt: -1 });

      await redisClient.set("feeds", JSON.stringify(feeds));

      res.json(feeds);

    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST FEED
  router.post("/", async (req, res) => {
    try {
      const { title, message } = req.body;

      const newFeed = await Feed.create({
        title,
        message,
      });

      // Clear cache
      await redisClient.del("feeds");

      // Emit realtime event
      io.emit("newFeed", newFeed);

      res.status(201).json(newFeed);

    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};