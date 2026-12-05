const { executeSecureQuery } = require('../config/db');
const crypto = require('crypto');
const path = require('path');

const STATUSES = ['available', 'reserved', 'sold'];

const PHOTOS = `COALESCE(
    (SELECT json_agg(json_build_object('id', ph.id, 'file_url', ph.file_url, 'caption', ph.caption) ORDER BY ph.id)
       FROM app.property_photos ph WHERE ph.property_id = p.id),
    '[]'::json) AS photos`;

async function uploadBufferToSupabaseStorage(file) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_PROPERTY_BUCKET || 'property-photos';

    if (!supabaseUrl || !serviceKey) {
        throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend .env');
    }

    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const objectKey = `properties/${Date.now()}-${crypto.randomUUID()}${ext}`;
    const uploadUrl = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/${encodeURIComponent(bucket)}/${objectKey}`;

    const uploadRes = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${serviceKey}`,
            apikey: serviceKey,
            'Content-Type': file.mimetype || 'application/octet-stream',
            'x-upsert': 'false'
        },
        body: file.buffer
    });

    if (!uploadRes.ok) {
        const errText = await uploadRes.text();
        throw new Error(`Supabase Storage upload failed (${uploadRes.status}): ${errText}`);
    }

    return `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${bucket}/${objectKey}`;
}

exports.createProperty = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'You do not have permission to create properties' });
    }
    const { title_no, location, area_sqm, asking_price, description, features, block_no, lot_no } = req.body;

    try {
        await executeSecureQuery(
            req.role,
            `CALL app.sp_create_property($1, $2, $3, $4, $5, $6::jsonb, $7, $8)`,
            [title_no, location, area_sqm, asking_price, description || null, JSON.stringify(features || {}),
             block_no ? String(block_no) : null, lot_no ? String(lot_no) : null]
        );
        res.json({ message: 'Property created successfully!' });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.getProperties = async (req, res) => {
    try {
        const search = req.query.search || '';
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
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

        const columns = req.role === 'agent'
            ? 'p.id, p.location, p.block_no, p.lot_no, p.description, p.asking_price, p.status'
            : 'p.*';
        const query = `
            SELECT ${columns}, ${PHOTOS}
            FROM app.properties p
            WHERE p.is_archived = FALSE
            AND p.location ILIKE $1
            AND ($4::text IS NULL OR p.status = $4)
            AND ($5::text IS NULL OR lower(btrim(p.block_no)) = lower($5))
            ORDER BY (p.status = 'available') DESC, p.location,
                     length(p.block_no), p.block_no, length(p.lot_no), p.lot_no, p.id
            LIMIT $2 OFFSET $3
        `;

        const result = await executeSecureQuery(req.role, query, [`%${search}%`, limit, offset, status, block]);

        res.json({
            page: page,
            limit: limit,
            search: search,
            status: status,
            block: block,
            total_returned: result.rowCount,
            results: result.rows
        });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.getArchivedProperties = async (req, res) => {
    try {
        const result = await executeSecureQuery(req.role, `SELECT * FROM app.properties WHERE is_archived = TRUE ORDER BY id`);
        res.json(result.rows);
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

// Supports multipart file upload (req.files / req.file) OR JSON { file_url, caption }
exports.addPhoto = async (req, res) => {
    const propertyId = parseInt(req.params.id, 10);
    const caption = req.body?.caption ? String(req.body.caption).trim() : null;

    if (!Number.isInteger(propertyId) || propertyId <= 0) {
        return res.status(400).json({ error: 'Invalid property id' });
    }

    const uploadedFiles = Array.isArray(req.files) && req.files.length > 0
        ? req.files
        : (req.file ? [req.file] : []);

    try {
        if (uploadedFiles.length > 0) {
            const insertedPhotos = [];
            for (const file of uploadedFiles) {
                const publicUrl = await uploadBufferToSupabaseStorage(file);
                const result = await executeSecureQuery(
                    req.role,
                    `INSERT INTO app.property_photos (property_id, file_url, caption)
                     VALUES ($1, $2, $3) RETURNING id, property_id, file_url, caption`,
                    [propertyId, publicUrl, caption]
                );
                insertedPhotos.push(result.rows[0]);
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

        const result = await executeSecureQuery(
            req.role,
            `INSERT INTO app.property_photos (property_id, file_url, caption)
             VALUES ($1, $2, $3) RETURNING id, property_id, file_url, caption`,
            [propertyId, file_url, caption]
        );
        res.json({ message: 'Photo added!', photo: result.rows[0] });
    } catch (err) {
        res.status(err.status || 500).json({ error: err.message });
    }
};

exports.setStatus = async (req, res) => {
    const propertyId = parseInt(req.params.id, 10);
    const { status } = req.body;
    if (!Number.isInteger(propertyId)) return res.status(400).json({ error: 'Invalid property id' });
    if (!['available', 'reserved'].includes(status)) {
        return res.status(400).json({ error: 'status must be available or reserved' });
    }

    try {
        await executeSecureQuery(req.role, `CALL app.sp_set_property_status($1, $2)`, [propertyId, status]);
        res.json({ message: `Lot marked as ${status}.` });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};

exports.archiveProperty = async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid property id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_archive_property($1)`, [id]);
        res.json({ message: 'Property archived.' });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};

exports.restoreProperty = async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid property id' });
    try {
        await executeSecureQuery(req.role, `CALL app.sp_restore_property($1)`, [id]);
        res.json({ message: 'Property restored.' });
    } catch (err) {
        res.status(err.code === 'P0001' ? 400 : 500).json({ error: err.message });
    }
};