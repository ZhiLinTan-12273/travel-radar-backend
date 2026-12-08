const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'TravelRadar backend is running!' });
});

const roomRoutes = require('./routes/roomRoutes');
app.use('/api/rooms', roomRoutes);

// F05 Itinerary & Meetup Points
const itineraryRoutes = require('./routes/itineraryRoutes');
app.use('/api/itinerary', itineraryRoutes);
// const tripRoutes = require('./routes/tripRoutes');
// app.use('/api/trips', tripRoutes);

module.exports = app;