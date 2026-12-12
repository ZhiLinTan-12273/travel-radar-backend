// src/models/roomModel.js
const pool = require('../config/db');

//Supabase PostgreSQL trips table
async function createRoom(code, title = 'Group trip', creatorId = null, startDate = null, endDate = null, status
) {
  const query = `
    INSERT INTO trips (name, room_code, creator_id, start_date, end_date, status)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *;
  `;
  const values = [title, code.toUpperCase(), creatorId, startDate, endDate, status];

  const result = await pool.query(query, values);
  return result.rows[0]; 
}

//find rooom from supabase
async function findByCode(code) {
  if (!code) return null;
  const searchCode = code.trim();

  const query = `
    SELECT * FROM trips
    WHERE room_code = $1
    LIMIT 1;
  `;
  const result = await pool.query(query, [searchCode]);
  return result.rows[0] || null;
}



async function addMember(tripId, userId, role = 'member') {
  const query = `
    INSERT INTO trip_members (trip_id, user_id, role, is_ghost_mode, joined_at)
    VALUES ($1, $2, $3, false, NOW())
    RETURNING *;
  `;
  const values = [tripId, userId, role];

  const result = await pool.query(query, values);
  return result.rows[0];
}

async function getMembersByTripId(tripId) {
  const query = `
    SELECT 
      tm.id AS member_id,
      tm.role,
      tm.is_ghost_mode,
      u.id AS user_id,
      u.name AS user_name
    FROM trip_members tm
    LEFT JOIN users u ON tm.user_id = u.id
    WHERE tm.trip_id = $1
    ORDER BY tm.joined_at ASC;
  `;
  const result = await pool.query(query, [tripId]);
  return result.rows;
}

/**
 * 查詢某個使用者在某個 trip 裡的角色。
 * 回傳 'leader'、'member'，如果不是這個 trip 的成員就回傳 null。
 * 給 itineraryController 檢查「是不是領隊」用。
 */
async function getMemberRole(tripId, userId) {
  const query = `
    SELECT role FROM trip_members
    WHERE trip_id = $1 AND user_id = $2
    LIMIT 1;
  `;
  const result = await pool.query(query, [tripId, userId]);
  return result.rows[0] ? result.rows[0].role : null;
}

/**
 * 找出使用者目前所在的 trip（還沒結束、最近加入的那一個），
 * 連同他在這個 trip 的角色和成員人數一起回傳。
 * Home 頁靠這個決定要顯示哪個行程、要不要顯示領隊按鈕。
 */
async function getCurrentTripByUserId(userId) {
  const query = `
    SELECT
      t.id,
      t.name,
      t.room_code,
      t.status,
      t.start_date,
      t.end_date,
      tm.role,
      (SELECT COUNT(*) FROM trip_members m WHERE m.trip_id = t.id)::int AS member_count
    FROM trip_members tm
    JOIN trips t ON t.id = tm.trip_id
    WHERE tm.user_id = $1
      AND (t.status IS NULL OR t.status <> 'completed')
    ORDER BY tm.joined_at DESC
    LIMIT 1;
  `;
  const result = await pool.query(query, [userId]);
  return result.rows[0] || null;
}

module.exports = {
  createRoom,
  findByCode,
  addMember,
  getMembersByTripId,
  getMemberRole,
  getCurrentTripByUserId,
};