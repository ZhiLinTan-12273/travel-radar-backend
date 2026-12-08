// src/routes/itineraryRoutes.js
// F05 Itinerary & Meetup Points — mounted at /api/itinerary in app.js
const express = require('express');
const router = express.Router();
const itineraryController = require('../controllers/itineraryController');

// List all meetup points of a trip (ordered by target time)
router.get('/:tripId', itineraryController.getWaypoints);

// Leader adds a new meetup point
router.post('/:tripId', itineraryController.createWaypoint);

// Leader marks a meetup point as arrived / skipped / upcoming
router.patch('/waypoint/:waypointId/status', itineraryController.updateWaypointStatus);

module.exports = router;
