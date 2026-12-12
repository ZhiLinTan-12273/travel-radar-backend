// src/routes/roomRoutes.js
const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');

router.post('/create', roomController.createRoom);

router.post('/join', roomController.joinRoom);
router.get('/:tripId/members', roomController.getRoomMembers);

// 使用者目前在哪個 trip、是 leader 還是 member
router.get('/user/:userId/current', roomController.getCurrentTrip);

module.exports = router;