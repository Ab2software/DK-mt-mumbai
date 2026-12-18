let express;
try {
  express = require('express');
} catch (e) {
  express = require('../../backend/node_modules/express');
}
const router = express.Router();
const resultController = require('../controllers/resultController');
const apiKeyAuth = require('../middleware/apiKeyAuth');

// 1. API Overview & Documentation (Public)
router.get('/', resultController.getApiOverview);

// 2. Today's live market results (all markets)
router.get('/today', apiKeyAuth, resultController.getTodayResults);

// 3. Live declared results only (markets with numbers declared today)
router.get('/live', apiKeyAuth, resultController.getLiveDeclaredResults);

// 4. All declared results history (supports ?date=YYYY-MM-DD, ?game_name=NAME, ?limit=50, ?page=1)
router.get('/all', apiKeyAuth, resultController.getAllDeclaredResults);

// 5. Latest declared results across markets
router.get('/latest', apiKeyAuth, resultController.getLatestResults);

// 6. All registered markets list and timings
router.get('/markets', apiKeyAuth, resultController.getMarketsList);

// 7. Results for a specific market
router.get('/market/:gameName', apiKeyAuth, resultController.getMarketResults);

// 8. Results for a specific date (YYYY-MM-DD)
router.get('/date/:date', apiKeyAuth, resultController.getResultByDate);

// 9. Full Panel & Jodi chart for a specific market
router.get('/chart/:gameName', apiKeyAuth, resultController.getMarketChart);

module.exports = router;
