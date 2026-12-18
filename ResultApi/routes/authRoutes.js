let express;
try {
  express = require('express');
} catch (e) {
  express = require('../../backend/node_modules/express');
}
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', authController.getProfile);
router.post('/regenerate-key', authController.regenerateApiKey);

module.exports = router;
