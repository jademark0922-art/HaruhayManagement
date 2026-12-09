const propertyRepository = require('../repositories/propertyRepository');
const { uploadPropertyPhoto } = require('../services/storageService');
const { parsePositiveInt, parsePositiveNumber, isNonEmptyString, sendError } = require('../utils/validation');

const STATUSES = ['available', 'reserved', 'sold'];

exports.createProperty = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'You do not have permission to create properties' });
    }
    const { title_no, location, description, features, block_no, lot_no } = req.body;
    const area_sqm = parsePositiveNumber(req.body?.area_sqm);
    const asking_price = parsePositiveNumber(req.body?.asking_price);

    if (!isNonEmptyString(title_no, 100)) return res.status(400).json({ error: 'title_no is required (max 100 characters).' });
    if (!isNonEmptyString(location, 200)) return res.status(400).json({ error: 'location is required (max 200 characters).' });
    if (!area_sqm) return res.status(400).json({ error: 'area_sqm must be greater than 0.' });
    if (!asking_price) return res.status(400).json({ error: 'asking_price must be greater than 0.' });

    try {
        await propertyRepository.createProperty(req.role, {
            title_no: title_no.trim(),
            location: location.trim(),
            area_sqm,
            asking_price,
            description: typeof description === 'string' ? description.trim() || null : null,
            featuresJson: JSON.stringify(features && typeof features === 'object' ? features : {}),
            block_no: block_no ? String(block_no).trim() : null,
            lot_no: lot_no ? String(lot_no).trim() : null
        });
        res.status(201).json({ message: 'Property created successfully!' });
    } catch (err) {
        sendError(res, err);
    }
};

exports.getProperties = async (req, res) => {
    try {
        const search = req.query.search || '';
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
        const offset = (page - 1) * limit;

        let status = null;
        if (req.query.status !== undefined) {
            if (!STATUSES.includes(req.query.status)) {
                return res.status(400).json({ error: 'status must be available, reserved or sold' });
            }
            status = req.query.status;
        }

        let block = null;
        if (req.query.block !== undefined) {
            block = String(req.query.block).trim();
            if (block.length === 0 || block.length > 20) {
                return res.status(400).json({ error: 'block must be 1 to 20 characters' });
            }
        }

        const rawRows = await propertyRepository.getProperties(req.role, { search, limit, offset, status, block });
        const totalCount = rawRows.length > 0 ? rawRows[0].total_count : 0;
        const rows = rawRows.map(({ total_count, ...rest }) => rest);

        res.json({
            page,
            limit,
            search,
            status,
            block,
            total_count: totalCount,
            total_returned: rows.length,
            results: rows
        });
    } catch (err) {
        sendError(res, err);
    }
};

exports.getArchivedProperties = async (req, res) => {
    try {
        const rows = await propertyRepository.getArchivedProperties(req.role);
        res.json(rows);
    } catch (err) {
        sendError(res, err);
    }
};

// Supports multipart file upload (req.files / req.file) OR JSON { file_url, caption }
exports.addPhoto = async (req, res) => {
    const propertyId = parsePositiveInt(req.params.id);
    const caption = req.body?.caption ? String(req.body.caption).trim() : null;

    if (!propertyId) {
        return res.status(400).json({ error: 'Invalid property id' });
    }

    const uploadedFiles = Array.isArray(req.files) && req.files.length > 0
        ? req.files
        : (req.file ? [req.file] : []);

    try {
        // Verify property exists and is active BEFORE uploading to Supabase Storage
        const exists = await propertyRepository.activePropertyExists(req.role, propertyId);
        if (!exists) {
            return res.status(404).json({ error: 'Property not found or archived.' });
        }

        if (uploadedFiles.length > 0) {
            const insertedPhotos = [];
            for (const file of uploadedFiles) {
                const publicUrl = await uploadPropertyPhoto(file);
                const photo = await propertyRepository.addPropertyPhoto(req.role, propertyId, publicUrl, caption);
                insertedPhotos.push(photo);
            }
            return res.json({
                message: 'Photo(s) uploaded!',
                photo: insertedPhotos[0],
                photos: insertedPhotos
            });
        }

        const { file_url } = req.body || {};
        if (typeof file_url !== 'string' || !/^https:\/\/\S+$/i.test(file_url)) {
            return res.status(400).json({ error: 'Please upload an image file or provide a valid https file_url' });
        }

        const photo = await propertyRepository.addPropertyPhoto(req.role, propertyId, file_url, caption);
        res.json({ message: 'Photo added!', photo });
    } catch (err) {
        sendError(res, err);
    }
};

// Mark a lot available or reserved. (A lot becomes sold only when a sale is recorded.)
exports.setStatus = async (req, res) => {
    const propertyId = parsePositiveInt(req.params.id);
    const { status } = req.body;
    if (!propertyId) return res.status(400).json({ error: 'Invalid property id' });
    if (!['available', 'reserved'].includes(status)) {
        return res.status(400).json({ error: 'status must be available or reserved' });
    }

    try {
        await propertyRepository.setPropertyStatus(req.role, propertyId, status);
        res.json({ message: `Lot marked as ${status}.` });
    } catch (err) {
        sendError(res, err);
    }
};

// Archive a property (admin or treasurer). Blocked while the lot has an active sale.
exports.archiveProperty = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid property id' });
    try {
        await propertyRepository.archiveProperty(req.role, id);
        res.json({ message: 'Property archived.' });
    } catch (err) {
        sendError(res, err);
    }
};

// Restore an archived property (admin or treasurer).
exports.restoreProperty = async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid property id' });
    try {
        await propertyRepository.restoreProperty(req.role, id);
        res.json({ message: 'Property restored.' });
    } catch (err) {
        sendError(res, err);
    }
};
