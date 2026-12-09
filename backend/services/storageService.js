const crypto = require('crypto');
const path = require('path');

async function uploadPropertyPhoto(file) {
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

module.exports = { uploadPropertyPhoto };
