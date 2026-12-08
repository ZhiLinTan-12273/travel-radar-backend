// src/models/itineraryModel.js
// Data layer for F05 (Itinerary & Meetup Points).
// Every function here only talks to the `waypoints` table through pool.query.
// Locations are stored as PostGIS geometry (SRID 4326 = normal GPS lat/lng)
// and always returned to the app as plain `latitude` / `longitude` numbers.
const pool = require('../config/db');

// Allowed values for waypoints.status.
// upcoming = not reached yet, arrived = group has reached it, skipped = leader skipped it.
const WAYPOINT_STATUSES = ['upcoming', 'arrived', 'skipped'];

// Shared SELECT list so every query returns the same shape to the controller.
// ST_Y = latitude, ST_X = longitude (PostGIS stores points as X=lng, Y=lat).
const WAYPOINT_COLUMNS = `
    id, trip_id, title, description, target_time, status, created_at,
    ST_Y(location::geometry) AS latitude,
    ST_X(location::geometry) AS longitude
`;

/**
 * Insert a new meetup point for a trip.
 * Note: ST_MakePoint takes (longitude, latitude) in that order.
 * @returns the newly created waypoint row
 */
const insertWaypoints = async (tripId, title, description, targetTime, latitude, longitude) => {
    const query = `
        INSERT INTO waypoints (trip_id, title, description, target_time, location, status)
        VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326), 'upcoming')
        RETURNING ${WAYPOINT_COLUMNS};
    `;
    const values = [tripId, title, description, targetTime, longitude, latitude];
    const result = await pool.query(query, values);
    return result.rows[0];
};

/**
 * Get every meetup point of a trip, earliest first.
 * The frontend uses this order to work out the "current" and "next" stop.
 * @returns array of waypoint rows (empty array if the trip has none)
 */
const getWaypointsByTripId = async (tripId) => {
    const query = `
        SELECT ${WAYPOINT_COLUMNS}
        FROM waypoints
        WHERE trip_id = $1
        ORDER BY target_time ASC, id ASC;
    `;
    const result = await pool.query(query, [tripId]);
    return result.rows;
};

/**
 * Get a single waypoint by its id.
 * Used by the controller to find which trip a waypoint belongs to
 * before checking whether the user is that trip's leader.
 * @returns the waypoint row, or null if it does not exist
 */
const getWaypointById = async (waypointId) => {
    const query = `
        SELECT ${WAYPOINT_COLUMNS}
        FROM waypoints
        WHERE id = $1
        LIMIT 1;
    `;
    const result = await pool.query(query, [waypointId]);
    return result.rows[0] || null;
};

/**
 * Change the status of one waypoint (e.g. 'upcoming' -> 'arrived').
 * The status is validated in the controller against WAYPOINT_STATUSES.
 * @returns the updated waypoint row, or null if the id does not exist
 */
const updateWaypointStatus = async (waypointId, status) => {
    const query = `
        UPDATE waypoints
        SET status = $2
        WHERE id = $1
        RETURNING ${WAYPOINT_COLUMNS};
    `;
    const result = await pool.query(query, [waypointId, status]);
    return result.rows[0] || null;
};

module.exports = {
    WAYPOINT_STATUSES,
    insertWaypoints,
    getWaypointsByTripId,
    getWaypointById,
    updateWaypointStatus,
};
