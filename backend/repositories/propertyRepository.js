const { executeSecureQuery } = require('../config/db');

const PHOTOS = `COALESCE(
    (SELECT json_agg(json_build_object('id', ph.id, 'file_url', ph.file_url, 'caption', ph.caption) ORDER BY ph.id)
       FROM app.property_photos ph WHERE ph.property_id = p.id),
    '[]'::json) AS photos`;

exports.createProperty = async (role, { title_no, location, area_sqm, asking_price, description, featuresJson, block_no, lot_no }) => {
    await executeSecureQuery(
        role,
        `CALL app.sp_create_property($1, $2, $3, $4, $5, $6::jsonb, $7, $8)`,
        [title_no, location, area_sqm, asking_price, description, featuresJson, block_no, lot_no]
    );
};

exports.getProperties = async (role, { search, limit, offset, status, block }) => {
    const columns = role === 'agent'
        ? 'p.id, p.title_no, p.area_sqm, p.location, p.block_no, p.lot_no, p.description, p.asking_price, p.status'
        : 'p.*';
    const query = `
        SELECT ${columns}, ${PHOTOS}, COUNT(*) OVER()::int AS total_count
        FROM app.properties p
        WHERE p.is_archived = FALSE
        AND p.location ILIKE $1
        AND ($4::text IS NULL OR p.status = $4)
        AND ($5::text IS NULL OR lower(btrim(p.block_no)) = lower($5))
        ORDER BY (p.status = 'available') DESC, p.location,
                 length(p.block_no), p.block_no, length(p.lot_no), p.lot_no, p.id
        LIMIT $2 OFFSET $3
    `;
    const result = await executeSecureQuery(role, query, [`%${search}%`, limit, offset, status, block]);
    return result.rows;
};

exports.getArchivedProperties = async (role) => {
    const result = await executeSecureQuery(role, `SELECT * FROM app.properties WHERE is_archived = TRUE ORDER BY id`);
    return result.rows;
};

exports.activePropertyExists = async (role, propertyId) => {
    const result = await executeSecureQuery(
        role,
        `SELECT id FROM app.properties WHERE id = $1 AND is_archived = FALSE`,
        [propertyId]
    );
    return result.rowCount > 0;
};

exports.addPropertyPhoto = async (role, propertyId, fileUrl, caption) => {
    const result = await executeSecureQuery(
        role,
        `INSERT INTO app.property_photos (property_id, file_url, caption)
         VALUES ($1, $2, $3) RETURNING id, property_id, file_url, caption`,
        [propertyId, fileUrl, caption]
    );
    return result.rows[0];
};

exports.setPropertyStatus = async (role, propertyId, status) => {
    await executeSecureQuery(role, `CALL app.sp_set_property_status($1, $2)`, [propertyId, status]);
};

exports.archiveProperty = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_archive_property($1)`, [id]);
};

exports.restoreProperty = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_restore_property($1)`, [id]);
};
