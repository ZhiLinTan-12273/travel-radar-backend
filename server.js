// server.js
require('dotenv').config();
const app = require('./src/app');


const authRouter = require('./src/user/auth');
app.use('/users', authRouter);

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 TravelRadar Server running on port ${PORT}`);
});