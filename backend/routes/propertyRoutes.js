const express = require('express');
const router = express.Router();
const multer = require('multer');
const propertyController = require('../controllers/propertyController');
const reservationController = require('../controllers/reservationController');
const requireAuth = require('../middleware/auth');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 10 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype && file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'));
        }
    }
});

const handlePhotoUpload = (req, res, next) => {
    upload.array('photos', 10)(req, res, (err) => {
        if (!err) return next();
        if (err instanceof multer.MulterError) {
            return res.status(400).json({ error: err.message });
        }
        return res.status(400).json({ error: err.message || 'Invalid file upload' });
    });
};

// Everyone logged in can list properties (agents only receive limited fields, see controller)
router.get('/', requireAuth, propertyController.getProperties);

// Admin and treasurer only
router.post('/', requireAuth.only('admin', 'treasurer'), propertyController.createProperty);
router.get('/archived', requireAuth.only('admin', 'treasurer'), propertyController.getArchivedProperties);
router.post('/:id/photos', requireAuth.only('admin', 'treasurer'), handlePhotoUpload, propertyController.addPhoto);
router.put('/:id/status', requireAuth.only('admin', 'treasurer'), propertyController.setStatus);
router.put('/:id/archive', requireAuth.only('admin', 'treasurer'), propertyController.archiveProperty);
router.put('/:id/restore', requireAuth.only('admin', 'treasurer'), propertyController.restoreProperty);

// Reservation read routes (admin, treasurer, and scoped agent); write routes (admin and treasurer only)
router.get('/reservations', requireAuth.only('admin', 'treasurer', 'agent'), reservationController.listReservations);
router.get('/:id/reservation', requireAuth.only('admin', 'treasurer', 'agent'), reservationController.getReservation);
router.post('/:id/reserve', requireAuth.only('admin', 'treasurer'), reservationController.reserve);
router.put('/:id/cancel-reservation', requireAuth.only('admin', 'treasurer'), reservationController.cancel);

module.exports = router;