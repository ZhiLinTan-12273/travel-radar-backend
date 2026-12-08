// src/controllers/itineraryController.js
// Business logic for F05 (Itinerary & Meetup Points).
// The controller validates the request, checks the user's role in the trip,
// then calls itineraryModel to read/write the database.
const itineraryModel = require('../models/itineraryModel');
const roomModel = require('../models/roomModel');

/** Turn a route/body value into a positive integer id, or null if invalid. */
function toId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Check that latitude/longitude are real GPS numbers. */
function isValidCoordinate(latitude, longitude) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  return (
    latitude !== '' && longitude !== '' &&
    latitude != null && longitude != null &&
    Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= -90 && lat <= 90 &&
    lng >= -180 && lng <= 180
  );
}

/**
 * GET /api/itinerary/:tripId
 * Returns every meetup point of the trip, ordered by target time.
 */
exports.getWaypoints = async (req, res) => {
  try {
    const tripId = toId(req.params.tripId);
    if (!tripId) {
      return res.status(400).json({ success: false, error: 'Valid tripId is required.' });
    }

    const waypoints = await itineraryModel.getWaypointsByTripId(tripId);
    return res.status(200).json({ success: true, waypoints });
  } catch (error) {
    console.error('Get waypoints error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * POST /api/itinerary/:tripId
 * Body: { userId, title, description?, targetTime, latitude, longitude }
 * Leader only: adds a new meetup point to the trip.
 */
exports.createWaypoint = async (req, res) => {
  try {
    const tripId = toId(req.params.tripId);
    const userId = toId(req.body.userId);
    const { title, description, targetTime, latitude, longitude } = req.body;

    // 1. Validate the input
    if (!tripId || !userId) {
      return res.status(400).json({ success: false, error: 'Valid tripId and userId are required.' });
    }
    if (!title || title.trim() === '') {
      return res.status(400).json({ success: false, error: 'Meetup point title is required.' });
    }
    if (!targetTime || Number.isNaN(new Date(targetTime).getTime())) {
      return res.status(400).json({ success: false, error: 'A valid target time is required.' });
    }
    if (!isValidCoordinate(latitude, longitude)) {
      return res.status(400).json({ success: false, error: 'Latitude must be -90..90 and longitude -180..180.' });
    }

    // 2. Only the trip leader can add meetup points
    const role = await roomModel.getMemberRole(tripId, userId);
    if (role !== 'leader') {
      return res.status(403).json({ success: false, error: 'Only the trip leader can add meetup points.' });
    }

    // 3. Save to Supabase (PostGIS point)
    const waypoint = await itineraryModel.insertWaypoints(
      tripId,
      title.trim(),
      description ? description.trim() : null,
      new Date(targetTime).toISOString(),
      Number(latitude),
      Number(longitude)
    );

    return res.status(201).json({ success: true, message: 'Meetup point added.', waypoint });
  } catch (error) {
    console.error('Create waypoint error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * PATCH /api/itinerary/waypoint/:waypointId/status
 * Body: { userId, status }  status = 'upcoming' | 'arrived' | 'skipped'
 * Leader only: marks a stop as arrived so the whole group moves on to the next stop.
 */
exports.updateWaypointStatus = async (req, res) => {
  try {
    const waypointId = toId(req.params.waypointId);
    const userId = toId(req.body.userId);
    const { status } = req.body;

    // 1. Validate the input
    if (!waypointId || !userId) {
      return res.status(400).json({ success: false, error: 'Valid waypointId and userId are required.' });
    }
    if (!itineraryModel.WAYPOINT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Status must be one of: ${itineraryModel.WAYPOINT_STATUSES.join(', ')}.`,
      });
    }

    // 2. Find which trip this waypoint belongs to
    const waypoint = await itineraryModel.getWaypointById(waypointId);
    if (!waypoint) {
      return res.status(404).json({ success: false, error: 'Meetup point not found.' });
    }

    // 3. Only the leader of that trip can change the group's progress
    const role = await roomModel.getMemberRole(waypoint.trip_id, userId);
    if (role !== 'leader') {
      return res.status(403).json({ success: false, error: 'Only the trip leader can update meetup points.' });
    }

    // 4. Save the new status
    const updated = await itineraryModel.updateWaypointStatus(waypointId, status);
    return res.status(200).json({ success: true, waypoint: updated });
  } catch (error) {
    console.error('Update waypoint status error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
};
