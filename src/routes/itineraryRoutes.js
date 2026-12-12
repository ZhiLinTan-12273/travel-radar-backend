// src/routes/itineraryRoutes.js
// Route 只負責「哪個網址 + 哪個 HTTP 方法 → 交給哪個 controller 函式」。
const express = require('express');
const router = express.Router();
const itineraryController = require('../controllers/itineraryController');

// 注意順序：'/waypoint/...' 要寫在 '/:tripId' 前面比較清楚，
// 不過這裡方法不同 (PATCH vs GET/POST)，所以不會互相搶。
router.patch('/waypoint/:waypointId/status', itineraryController.updateWaypointStatus);

router.get('/:tripId', itineraryController.getWaypoints);
router.post('/:tripId', itineraryController.addWaypoint);

module.exports = router;
