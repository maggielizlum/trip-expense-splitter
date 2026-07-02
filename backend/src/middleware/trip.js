import pool from '../db.js';

export async function requireTripMember(req, res, next) {
  const tripId = Number(req.params.tripId ?? req.params.id);

  if (!Number.isInteger(tripId) || tripId <= 0) {
    return res.status(400).json({ error: 'Invalid trip id' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT 1 FROM trip_members WHERE trip_id = ? AND user_id = ?',
      [tripId, req.user.id],
    );

    if (rows.length === 0) {
      return res.status(403).json({ error: 'You are not a member of this trip' });
    }

    req.tripId = tripId;
    return next();
  } catch (error) {
    console.error('Trip membership check failed:', error.message);
    return res.status(500).json({ error: 'Could not verify trip membership' });
  }
}
