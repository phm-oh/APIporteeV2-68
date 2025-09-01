var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/', function(req, res, next) {
  res.json({ 
    message: 'API Server กำลังทำงาน',
    version: '1.0.0',
    endpoints: {
      users: '/users',
      students: '/students'
    }
  });
});

module.exports = router;