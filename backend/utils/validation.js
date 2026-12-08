// backend/utils/validation.js

// Accepts only positive integers (rejects "12abc", 0, negatives, floats, null)
function parsePositiveInt(val) {
    if (typeof val === 'number') {
        return Number.isInteger(val) && val > 0 ? val : null;
    }
    if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
        const n = Number(val.trim());
        return Number.isSafeInteger(n) && n > 0 ? n : null;
    }
    return null;
}

// Accepts finite positive numbers (for prices, amounts, areas)
function parsePositiveNumber(val) {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? n : null;
}

function isNonEmptyString(val, maxLen = 255) {
    return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= maxLen;
}

// Preserves err.status from db.js (e.g. 409 duplicate, 400 constraint/P0001)
function sendError(res, err) {
    const status = err.status || (err.code === 'P0001' ? 400 : 500);
    return res.status(status).json({ error: err.message });
}

module.exports = {
    parsePositiveInt,
    parsePositiveNumber,
    isNonEmptyString,
    sendError
};