// src/models/itineraryModel.js
// Model 只負責跟資料庫 (Supabase PostgreSQL + PostGIS) 溝通，不處理 HTTP。
const pool = require('../config/db');

/**
 * 新增一個集合點 (waypoint)。
 * 注意：ST_MakePoint 的順序是 (經度 longitude, 緯度 latitude)，
 * 所以 values 陣列裡 $5 放 longitude、$6 放 latitude。
 * RETURNING 時再用 ST_Y / ST_X 把位置拆回緯度、經度給前端。
 */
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

/**
 * 取得某個行程的所有集合點，依照集合時間由早到晚排序。
 * 前端拿到這個清單後，可以自己算出：
 * - 已完成幾站 (status = 'arrived' 的數量)
 * - Current Location (最後一個 arrived)
 * - Next Up (第一個 upcoming)
 */
const getWaypointsByTripId = async (tripId) => {
    const query = `
        SELECT id, trip_id, title, description, target_time, status,
               ST_Y(location::geometry) AS latitude,
               ST_X(location::geometry) AS longitude
        FROM waypoints
        WHERE trip_id = $1
        ORDER BY target_time ASC;
    `;
    const result = await pool.query(query, [tripId]);
    return result.rows;
};

/**
 * 用 id 找一個集合點。
 * PATCH 的時候需要先知道這個點屬於哪個 trip，才能檢查使用者是不是那個 trip 的領隊。
 */
const getWaypointById = async (waypointId) => {
    const query = `
        SELECT id, trip_id, title, status
        FROM waypoints
        WHERE id = $1
        LIMIT 1;
    `;
    const result = await pool.query(query, [waypointId]);
    return result.rows[0] || null;
};

/**
 * 更新集合點的狀態，例如領隊按下「Mark arrived」→ 'arrived'。
 * 找不到這個 id 時回傳 null。
 */
const updateWaypointStatus = async (waypointId, status) => {
    const query = `
        UPDATE waypoints
        SET status = $2
        WHERE id = $1
        RETURNING id, trip_id, title, description, target_time, status,
                  ST_Y(location::geometry) AS latitude,
                  ST_X(location::geometry) AS longitude;
    `;
    const result = await pool.query(query, [waypointId, status]);
    return result.rows[0] || null;
};

module.exports = {
    insertWaypoints,
    getWaypointsByTripId,
    getWaypointById,
    updateWaypointStatus,
};
