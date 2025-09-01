const express = require('express');
const router  = express.Router();
const studentController = require('../controllers/studentController');

router.get( '/', studentController.showAllStudents );
router.get(  '/:id' , studentController.showStudentByID);
router.post( '/insert',  studentController.insertStudent  );
router.put( '/:id' , studentController.updateStudent );
router.delete('/:id'  , studentController.deleteStudent);

module.exports = router;