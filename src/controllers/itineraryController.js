// src/controllers/itineraryController.js
// Controller 負責：讀取 request → 檢查資料和權限 → 呼叫 model → 回傳 response。
const itineraryModel = require('../models/itineraryModel');
const roomModel = require('../models/roomModel');

// 集合點允許的狀態
const ALLOWED_STATUS = ['upcoming', 'arrived'];

/**
 * 檢查這個使用者是不是這個 trip 的領隊。
 * 只在前端把按鈕藏起來不夠，別人還是可以直接打 API，
 * 所以後端也要再檢查一次。
 */
async function isLeader(tripId, userId) {
  if (!userId) return false;
  const role = await roomModel.getMemberRole(tripId, userId);
  return role === 'leader';
}

/**
 * GET /api/itinerary/:tripId
 * 列出這個行程的所有集合點（所有成員都可以看）。
 */
exports.getWaypoints = async (req, res) => {
  try {
    const { tripId } = req.params;
    const waypoints = await itineraryModel.getWaypointsByTripId(tripId);
    return res.status(200).json({ success: true, waypoints });
  } catch (error) {
    console.error('Get waypoints error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * POST /api/itinerary/:tripId
 * 新增集合點，只有領隊可以用。
 * body: { userId, title, description, targetTime, latitude, longitude }
 */
exports.addWaypoint = async (req, res) => {
  try {
    const { tripId } = req.params;
    const { userId, title, description, targetTime, latitude, longitude } = req.body;

    // 1. 權限：只有領隊可以新增
    if (!(await isLeader(tripId, userId))) {
      return res.status(403).json({
        success: false,
        error: 'Only the trip leader can add meetup points.'
      });
    }

    // 2. 檢查必填欄位
    if (!title || title.trim() === '') {
      return res.status(400).json({ success: false, error: 'Name is required.' });
    }

    // targetTime 建議前端用 date.toISOString() 傳過來
    if (!targetTime || isNaN(new Date(targetTime).getTime())) {
      return res.status(400).json({ success: false, error: 'A valid meet time is required.' });
    }

    // 3. 檢查經緯度範圍：緯度 -90 ~ 90，經度 -180 ~ 180
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (latitude === undefined || latitude === '' || isNaN(lat) || lat < -90 || lat > 90) {
      return res.status(400).json({ success: false, error: 'Latitude must be between -90 and 90.' });
    }
    if (longitude === undefined || longitude === '' || isNaN(lng) || lng < -180 || lng > 180) {
      return res.status(400).json({ success: false, error: 'Longitude must be between -180 and 180.' });
    }

    // 4. 寫進資料庫
    const waypoint = await itineraryModel.insertWaypoints(
      tripId,
      title.trim(),
      description ? description.trim() : null,
      targetTime,
      lat,
      lng
    );

    return res.status(201).json({ success: true, waypoint });
  } catch (error) {
    console.error('Add waypoint error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * PATCH /api/itinerary/waypoint/:waypointId/status
 * 更新集合點狀態（例如 Mark arrived），只有領隊可以用。
 * body: { userId, status }
 */
exports.updateWaypointStatus = async (req, res) => {
  try {
    const { waypointId } = req.params;
    const { userId, status } = req.body;

    // 1. 狀態只能是允許的值
    if (!ALLOWED_STATUS.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Status must be one of: ${ALLOWED_STATUS.join(', ')}.`
      });
    }

    // 2. 先找出這個集合點，才知道它屬於哪個 trip
    const waypoint = await itineraryModel.getWaypointById(waypointId);
    if (!waypoint) {
      return res.status(404).json({ success: false, error: 'Meetup point not found.' });
    }

    // 3. 權限：只有這個 trip 的領隊可以改
    if (!(await isLeader(waypoint.trip_id, userId))) {
      return res.status(403).json({
        success: false,
        error: 'Only the trip leader can update meetup points.'
      });
    }

    // 4. 更新資料庫
    const updated = await itineraryModel.updateWaypointStatus(waypointId, status);
    return res.status(200).json({ success: true, waypoint: updated });
  } catch (error) {
    console.error('Update waypoint status error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
};
