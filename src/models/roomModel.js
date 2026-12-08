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

module.exports = {
  createRoom,
  findByCode,
  addMember,
  getMembersByTripId,
};