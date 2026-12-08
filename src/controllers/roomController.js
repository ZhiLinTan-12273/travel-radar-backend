// src/controllers/roomController.js
const roomModel = require('../models/roomModel');

//randomly create six digit code
 function createRoomCodeRandomly() {
  const number = '0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    const randomIndex = Math.floor(Math.random() * number.length);
    result += number.charAt(randomIndex);
  }
  return result;
}

/**
 * Automatically calculate the trip status based on today's date
 * 1. Today is not yet the start date -> upcoming
 * 2. Today falls between the start and end dates -> in_progress
 * 3. Today is after the end date -> completed
 */
function statusForTrip(startDateStr, endDateStr) {
  if (!startDateStr || !endDateStr) return 'upcoming';

  const todayStr = new Date().toISOString().split('T')[0];

  if (todayStr < startDateStr) {
    return 'upcoming';
  } else if (todayStr > endDateStr) {
    return 'completed';
  } else {
    return 'in_progress';
  }
}

exports.createRoom = async (req, res) => {
  try {
    const { leaderName, title, creatorId, startDate, endDate } = req.body;

    if (!leaderName || leaderName.trim() === '') { // Validate that leaderName is provided and not empty
      return res.status(400).json({
        success: false,
        error: 'Leader name is required.'
      });
    }

    // randomly create six-digit code and using awiat to check is it duplicates 
    let roomCode = createRoomCodeRandomly(); //call the function
    while (await roomModel.findByCode(roomCode)) {
      roomCode = createRoomCodeRandomly();
    }

    //call the function statusForTrip to make sure the status is it upcoming or in progress
    const status = statusForTrip(startDate, endDate);

    // call roomModel write all of it below to the supabase 
    const newRoom = await roomModel.createRoom(
      roomCode,
      title ? title.trim() : 'Group Trip',
      creatorId,
      startDate,
      endDate,
      status
    );

    if (creatorId) {
      await roomModel.addMember(newRoom.id, creatorId, 'leader');
    }

    return res.status(201).json({
      success: true,
      message: 'Room created successfully in database.',
      roomCode: newRoom.room_code || newRoom.code,
      room: newRoom
    });
  } catch (error) {
    console.error('Create room error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.joinRoom = async (req, res) => {
  try {
    const inputCode = req.body.code || req.body.roomCode;
    let userId = req.body.userId;

    // make sure user type the room code, wont empty
    if (!inputCode || typeof inputCode !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Room code is required.'
      });
    }

    const cleanCode = inputCode.trim().toUpperCase();

    if (cleanCode.length !== 6) {
      return res.status(400).json({
        success: false,
        error: 'Room code must be exactly 6 characters.'
      });
    }

    // check the room if exists in the database
    const targetRoom = await roomModel.findByCode(cleanCode);
    if (!targetRoom) {
      return res.status(404).json({
        success: false,
        error: 'Room not found.'
      });
    }

    // Fallback userId if not provided by the frontend
    if (!userId) {
      userId = targetRoom.creator_id || 1;
    }

    // Insert the user into the trip_members table as a regular member
    const member = await roomModel.addMember(targetRoom.id, userId, 'member');

    return res.status(200).json({
      success: true,
      message: `Successfully joined room: ${targetRoom.name}`,
      roomCode: targetRoom.room_code,
      trip: targetRoom,
      member: member
    });
  } catch (error) {
    console.error('Join error detail:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.getRoomMembers = async (req, res) => {
  try {
    const { tripId } = req.params;
    const members = await roomModel.getMembersByTripId(tripId);
    return res.status(200).json({ success: true, members });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * GET /api/rooms/user/:userId/current
 * Returns the user's active trip and their role in it ('leader' | 'member').
 * Responds with trip: null (not an error) when the user has not joined any trip yet.
 */
exports.getCurrentTrip = async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ success: false, error: 'Valid userId is required.' });
    }

    const trip = await roomModel.getCurrentTripForUser(userId);
    return res.status(200).json({ success: true, trip });
  } catch (error) {
    console.error('Get current trip error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
};
