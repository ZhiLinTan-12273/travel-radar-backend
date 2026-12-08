const pool = require('../config/db');

const insertWaypoints = async (tripId, title, description, targetTime, latitude, longitude) => {
    const query = `
        INSERT INTO waypoints (trip_id, title, description, target_time, location, status)
        VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326), 'upcoming')
        RETURNING id, trip_id, title, description, target_time, status,
                ST_Y(location::geometry) AS latitude,
                ST_X(location::geometry) AS longitude;
    `;
    const values = [tripId, title, description, targetTime, longitude, latitude];
    const result = await pool.query(query, values);
    return result.rows[0];
};

const getWayPoint = async (tripId) => {
    const query = `
        SELECT id, trip_id, title, description, target_time, status,
            ST_Y(location::geometry) AS latitude,
            ST_X(location::geometry) AS longitude
        FROM waypoints
        WHERE trip_id = $1
        ORDER BY target_time ASC;
    `;
}

module.exports = { insertWaypoints };

