const salesRepository = require('../repositories/salesRepository');
const { parsePositiveInt, parsePositiveNumber, isNonEmptyString, sendError } = require('../utils/validation');

exports.createSale = async (req, res) => {
    if (req.role === 'agent') return res.status(403).json({ error: 'Agents cannot record sales' });

    const property_id = parsePositiveInt(req.body?.property_id);
    const client_id = parsePositiveInt(req.body?.client_id);
    const sale_price = parsePositiveNumber(req.body?.sale_price);
    const rawCommission = req.body?.commission_amount;
    const commission_amount = rawCommission === 0 || rawCommission === '0' ? 0 : parsePositiveNumber(rawCommission);

    const rawAgentId = req.body?.agent_id;
    const agent_id = (rawAgentId === undefined || rawAgentId === null || rawAgentId === '')
        ? null
        : parsePositiveInt(rawAgentId);

    const rawStaffId = req.body?.staff_id;
    const staff_id = (rawStaffId === undefined || rawStaffId === null || rawStaffId === '')
        ? null
        : parsePositiveInt(rawStaffId);

    const payment_type = isNonEmptyString(req.body?.payment_type, 50) ? req.body.payment_type.trim() : null;
    const term_months = req.body?.term_months ? parseInt(req.body.term_months, 10) : 0;

    if (!property_id) return res.status(400).json({ error: 'Valid property_id is required.' });
    if (!client_id) return res.status(400).json({ error: 'Valid client_id is required.' });
    if (!sale_price) return res.status(400).json({ error: 'sale_price must be greater than 0.' });
    if (commission_amount === null || commission_amount < 0) {
        return res.status(400).json({ error: 'commission_amount must be 0 or greater.' });
    }
    if (!payment_type) return res.status(400).json({ error: 'payment_type is required.' });
    if (!Number.isInteger(term_months) || term_months < 0) {
        return res.status(400).json({ error: 'term_months must be 0 or a positive integer.' });
    }
    if (rawAgentId !== undefined && rawAgentId !== null && rawAgentId !== '' && !agent_id) {
        return res.status(400).json({ error: 'Invalid agent_id.' });
    }
    if (rawStaffId !== undefined && rawStaffId !== null && rawStaffId !== '' && !staff_id) {
        return res.status(400).json({ error: 'Invalid staff_id.' });
    }

    try {
        await salesRepository.createSale(req.role, {
            property_id,
            client_id,
            agent_id,
            sale_price,
            commission_amount,
            payment_type,
            term_months,
            staff_id
        });
        res.status(201).json({ message: 'Sale recorded successfully and schedules generated!' });
    } catch (err) {
        sendError(res, err);
    }
};

// 1. Get ONLY ACTIVE sales (is_archived = FALSE); scoped by req.agentId when req.role === 'agent'
exports.getSales = async (req, res) => {
    try {
        if (req.role === 'agent') {
            const agentId = parsePositiveInt(req.agentId);
            if (!agentId) {
                return res.status(403).json({ error: 'Agent access only.' });
            }

            const rows = await salesRepository.getActiveSalesByAgent(req.role, agentId);
            return res.json(rows);
        }

        const rows = await salesRepository.getActiveSales(req.role);
        res.json(rows);
    } catch (err) {
        sendError(res, err);
    }
};

// 2. Get ONLY ARCHIVED sales (is_archived = TRUE)
exports.getArchivedSales = async (req, res) => {
    try {
        const rows = await salesRepository.getArchivedSales(req.role);
        res.json(rows);
    } catch (err) {
        sendError(res, err);
    }
};

exports.archiveSale = async (req, res) => {
    const id = parsePositiveInt(req.params.id ?? req.body?.sale_id);
    if (!id) return res.status(400).json({ error: 'Invalid sale id' });

    try {
        await salesRepository.archiveSale(req.role, id);
        res.json({ message: 'Sale archived successfully.' });
    } catch (err) {
        sendError(res, err);
    }
};

// Restore an archived sale (admin or treasurer). The lot, client and agent must not be archived.
exports.restoreSale = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'Only Admin or Treasurer can restore sales.' });
    }
    const sale_id = parsePositiveInt(req.params.id ?? req.body?.sale_id);
    if (!sale_id) return res.status(400).json({ error: 'Invalid sale_id' });
    try {
        await salesRepository.restoreSale(req.role, sale_id);
        res.json({ message: 'Sale restored.' });
    } catch (err) {
        sendError(res, err);
    }
};

// Reverse an accidental sale: archive the sale and return its property to available status
exports.reverseSale = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'Only Admin or Treasurer can reverse sales.' });
    }

    const saleId = parsePositiveInt(req.params.id ?? req.body?.sale_id);
    if (!saleId) {
        return res.status(400).json({ error: 'Invalid sale id.' });
    }

    try {
        const sale = await salesRepository.findSalePropertyById(req.role, saleId);
        if (!sale) {
            return res.status(404).json({ error: 'Sale not found.' });
        }

        const propertyId = parsePositiveInt(sale.property_id);
        await salesRepository.archiveSale(req.role, saleId);

        if (propertyId) {
            await salesRepository.markPropertyAvailable(req.role, propertyId);
        }

        res.json({
            message: 'Sale reversed (archived) and property set back to available.',
            sale_id: saleId,
            property_id: propertyId,
        });
    } catch (err) {
        sendError(res, err);
    }
};

// 3. Get the specific remaining balance for a client's sale
exports.getClientBalance = async (req, res) => {
    if (!['admin', 'treasurer'].includes(req.role)) {
        return res.status(403).json({ error: 'Agents cannot view financial data.' });
    }

    const sale_id = parsePositiveInt(req.params.sale_id);
    if (!sale_id) return res.status(400).json({ error: 'Invalid sale id' });

    try {
        const balance = await salesRepository.getClientBalance(req.role, sale_id);
        if (!balance) {
            return res.status(404).json({ error: 'Sale not found' });
        }

        res.json(balance);
    } catch (err) {
        sendError(res, err);
    }
};

exports.getSchedules = async (req, res) => {
    const sale_id = parsePositiveInt(req.params.sale_id);
    if (!sale_id) return res.status(400).json({ error: 'Invalid sale id' });
    try {
        const rows = await salesRepository.getSchedulesBySale(req.role, sale_id);
        res.json(rows);
    } catch (err) {
        sendError(res, err);
    }
};
