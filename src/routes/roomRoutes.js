// src/routes/roomRoutes.js
const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');

router.post('/create', roomController.createRoom);

router.post('/join', roomController.joinRoom);
router.get('/:tripId/members', roomController.getRoomMembers);
router.get('/user/:userId/current', roomController.getCurrentTrip);

module.exports = router;