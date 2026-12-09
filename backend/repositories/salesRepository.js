const { executeSecureQuery } = require('../config/db');

exports.createSale = async (role, { property_id, client_id, agent_id, sale_price, commission_amount, payment_type, term_months, staff_id }) => {
    await executeSecureQuery(
        role,
        `CALL app.sp_create_sale($1, $2, $3, $4, $5, $6, $7, $8)`,
        [property_id, client_id, agent_id, sale_price, commission_amount, payment_type, term_months, staff_id]
    );
};

exports.getActiveSalesByAgent = async (role, agentId) => {
    const query = `
        SELECT s.id, s.property_id, s.client_id, s.agent_id, s.sale_price, s.sale_date, s.created_at,
               c.full_name AS client_name, p.title_no, p.area_sqm,
               a.name AS agent_name
        FROM app.sales s
        JOIN app.clients c ON s.client_id = c.id
        JOIN app.properties p ON s.property_id = p.id
        LEFT JOIN app.agents a ON a.id = s.agent_id
        WHERE s.is_archived = FALSE
          AND s.agent_id = $1
    `;
    const result = await executeSecureQuery(role, query, [agentId], agentId);
    return result.rows;
};

exports.getActiveSales = async (role) => {
    const query = `
        SELECT s.*, c.full_name as client_name, p.title_no,
               a.name AS agent_name, st.full_name AS staff_name
        FROM app.sales s
        JOIN app.clients c ON s.client_id = c.id
        JOIN app.properties p ON s.property_id = p.id
        LEFT JOIN app.agents a ON a.id = s.agent_id
        LEFT JOIN app.staff st ON st.id = s.staff_id
        WHERE s.is_archived = FALSE
    `;
    const result = await executeSecureQuery(role, query);
    return result.rows;
};

exports.getArchivedSales = async (role) => {
    const query = `
        SELECT s.*, c.full_name as client_name, p.title_no,
               a.name AS agent_name, st.full_name AS staff_name
        FROM app.sales s
        JOIN app.clients c ON s.client_id = c.id
        JOIN app.properties p ON s.property_id = p.id
        LEFT JOIN app.agents a ON a.id = s.agent_id
        LEFT JOIN app.staff st ON st.id = s.staff_id
        WHERE s.is_archived = TRUE
    `;
    const result = await executeSecureQuery(role, query);
    return result.rows;
};

exports.archiveSale = async (role, id) => {
    await executeSecureQuery(role, `CALL app.sp_archive_sale($1)`, [id]);
};

exports.restoreSale = async (role, saleId) => {
    await executeSecureQuery(role, `CALL app.sp_restore_sale($1)`, [saleId]);
};

exports.findSalePropertyById = async (role, saleId) => {
    const result = await executeSecureQuery(
        role,
        `SELECT id, property_id FROM app.sales WHERE id = $1`,
        [saleId]
    );
    return result.rows[0] || null;
};

exports.markPropertyAvailable = async (role, propertyId) => {
    await executeSecureQuery(
        role,
        `UPDATE app.properties SET status = 'available', is_archived = FALSE WHERE id = $1`,
        [propertyId]
    );
};

exports.getClientBalance = async (role, saleId) => {
    const query = `
        SELECT
            s.id AS sale_id,
            c.full_name AS client_name,
            p.title_no AS property_title,
            s.sale_price,
            s.sale_price - app.fn_get_remaining_balance(s.id) AS total_paid,
            app.fn_get_remaining_balance(s.id) AS remaining_balance,
            app.fn_count_pending_schedules(s.id) AS pending_installments
        FROM app.sales s
        JOIN app.clients c ON s.client_id = c.id
        JOIN app.properties p ON s.property_id = p.id
        WHERE s.id = $1;
    `;
    const result = await executeSecureQuery(role, query, [saleId]);
    return result.rows[0] || null;
};

exports.getSchedulesBySale = async (role, saleId) => {
    const result = await executeSecureQuery(
        role,
        `SELECT id, sale_id, due_date, amount_due, status
           FROM app.payment_schedules WHERE sale_id = $1 ORDER BY due_date, id`,
        [saleId]
    );
    return result.rows;
};
