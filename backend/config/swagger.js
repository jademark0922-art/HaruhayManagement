// backend/config/swagger.js
// Complete API documentation for every route in the project.
// "Roles" in each description = who is allowed to call it.

const STAFF = 'Roles: admin, treasurer.';
const ADMIN = 'Roles: admin only.';
const ANY = 'Roles: admin, treasurer, agent.';

const obj = (properties, required) => ({
    required: true,
    content: { 'application/json': { schema: { type: 'object', required, properties } } }
});
const idParam = (name = 'id') => ({ in: 'path', name, required: true, schema: { type: 'integer' } });
const R = (description) => ({ description });
const std = { 401: R('Missing, invalid or expired token'), 403: R('Your role is not allowed to do this') };

const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'Haruhay Realty Management System API',
        version: '1.2.0',
        description: 'API for property sales, payments, the ledger and archiving. Log in first, copy the token, click Authorize and paste it.'
    },
    servers: [{ url: 'http://localhost:3000', description: 'Local Development Server' }],
    components: {
        securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }
    },
    security: [{ bearerAuth: [] }],
    paths: {
        // ---------------- Authentication ----------------
        '/api/login': {
            post: {
                summary: 'Login with access code',
                description: 'No token needed. Limited to a few failed tries per 15 minutes.',
                tags: ['Authentication'],
                security: [],
                requestBody: obj({ code: { type: 'string', example: 'YOUR-ACCESS-CODE' } }, ['code']),
                responses: { 200: R('Returns token and role'), 401: R('Invalid access code'), 429: R('Too many attempts') }
            }
        },
        '/api/logout': {
            post: {
                summary: 'Logout (the token stops working)',
                description: ANY,
                tags: ['Authentication'],
                responses: { 200: R('Logged out'), 401: std[401] }
            }
        },

        // ---------------- Properties ----------------
        '/api/properties': {
            get: {
                summary: 'List active lots (price, status, block, lot, photos)',
                description: ANY + ' Agents see only: location, block, lot, description, asking price, status, photos. Staff also see title number.',
                tags: ['Properties'],
                parameters: [
                    { in: 'query', name: 'search', schema: { type: 'string' }, description: 'Search by location' },
                    { in: 'query', name: 'block', schema: { type: 'string' }, description: 'Filter by block number' },
                    { in: 'query', name: 'status', schema: { type: 'string', enum: ['available', 'reserved', 'sold'] } },
                    { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
                    { in: 'query', name: 'limit', schema: { type: 'integer', default: 10, maximum: 100 } }
                ],
                responses: { 200: R('List of lots (available first)'), 400: R('Bad filter value'), 401: std[401] }
            },
            post: {
                summary: 'Create a lot',
                description: STAFF,
                tags: ['Properties'],
                requestBody: obj({
                    title_no: { type: 'string', example: 'TCT-12345' },
                    location: { type: 'string', example: 'Cebu City' },
                    area_sqm: { type: 'number', example: 500 },
                    asking_price: { type: 'number', example: 1000000 },
                    description: { type: 'string', example: 'Corner lot near the road' },
                    features: { type: 'object', example: { road: 'concrete' } },
                    block_no: { type: 'string', example: '3' },
                    lot_no: { type: 'string', example: '12' }
                }, ['title_no', 'location', 'area_sqm', 'asking_price']),
                responses: { 200: R('Lot created'), 400: R('Rule broken (e.g. same block and lot already exists)'), ...std }
            }
        },
        '/api/properties/archived': {
            get: {
                summary: 'List archived lots',
                description: STAFF,
                tags: ['Properties'],
                responses: { 200: R('Archived lots'), ...std }
            }
        },
        '/api/properties/{id}/photos': {
            post: {
                summary: 'Add a photo to a lot',
                description: STAFF + ' The file_url must start with https://',
                tags: ['Properties'],
                parameters: [idParam()],
                requestBody: obj({
                    file_url: { type: 'string', example: 'https://example.com/lot1.jpg' },
                    caption: { type: 'string', example: 'Front view' }
                }, ['file_url']),
                responses: { 200: R('Photo added'), 400: R('Invalid URL or id'), ...std }
            }
        },
        '/api/properties/{id}/status': {
            put: {
                summary: 'Set lot status (available or reserved)',
                description: STAFF + ' "sold" is set only by recording a sale. Reopening a sold lot is admin only and needs the sale archived first.',
                tags: ['Properties'],
                parameters: [idParam()],
                requestBody: obj({ status: { type: 'string', enum: ['available', 'reserved'], example: 'reserved' } }, ['status']),
                responses: { 200: R('Status updated'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/properties/{id}/archive': {
            put: {
                summary: 'Archive a lot',
                description: STAFF + ' Blocked while the lot has an active sale.',
                tags: ['Properties'],
                parameters: [idParam()],
                responses: { 200: R('Archived'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/properties/{id}/restore': {
            put: {
                summary: 'Restore an archived lot',
                description: STAFF + ' Blocked if another active lot uses the same location, block and lot.',
                tags: ['Properties'],
                parameters: [idParam()],
                responses: { 200: R('Restored'), 400: R('Rule broken'), ...std }
            }
        },

        // ---------------- Sales ----------------
        '/api/sales': {
            post: {
                summary: 'Record a sale (creates the payment schedule)',
                description: STAFF + ' staff_id (the staff who handled the visit) is required. If agent_id is left out, the agent the client is assigned to is used.',
                tags: ['Sales'],
                requestBody: obj({
                    property_id: { type: 'integer', example: 1 },
                    client_id: { type: 'integer', example: 1 },
                    staff_id: { type: 'integer', example: 1, description: 'Staff who handled the visit (required)' },
                    agent_id: { type: 'integer', example: 1, description: 'Optional. If left out, the agent the client is assigned to is used.' },
                    sale_price: { type: 'number', example: 1200000 },
                    commission_amount: { type: 'number', example: 50000 },
                    payment_type: { type: 'string', example: 'installment' },
                    term_months: { type: 'integer', example: 12 }
                }, ['property_id', 'client_id', 'staff_id', 'sale_price', 'payment_type']),
                responses: { 200: R('Sale recorded'), 400: R('Rule broken'), ...std }
            },
            get: {
                summary: 'List sales (shows agent_name and staff_name)',
                description: STAFF,
                tags: ['Sales'],
                responses: { 200: R('Sales'), ...std }
            }
        },
        '/api/sales/archived': {
            get: {
                summary: 'List archived sales',
                description: STAFF,
                tags: ['Sales'],
                responses: { 200: R('Archived sales'), ...std }
            }
        },
        '/api/sales/archive': {
            put: {
                summary: 'Archive a sale',
                description: STAFF,
                tags: ['Sales'],
                requestBody: obj({ sale_id: { type: 'integer', example: 1 } }, ['sale_id']),
                responses: { 200: R('Archived'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/sales/restore': {
            put: {
                summary: 'Restore an archived sale',
                description: STAFF + ' The lot, client and agent must not be archived, and the lot must have no other active sale. The lot becomes sold again.',
                tags: ['Sales'],
                requestBody: obj({ sale_id: { type: 'integer', example: 1 } }, ['sale_id']),
                responses: { 200: R('Restored'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/sales/{sale_id}/balance': {
            get: {
                summary: 'Client balance for a sale',
                description: STAFF,
                tags: ['Sales'],
                parameters: [idParam('sale_id')],
                responses: { 200: R('Balance'), ...std }
            }
        },

        // ---------------- Clients ----------------
        '/api/clients': {
            post: {
                summary: 'Create a client',
                description: STAFF,
                tags: ['Clients'],
                requestBody: obj({
                    full_name: { type: 'string', example: 'Juan Dela Cruz' },
                    contact_no: { type: 'string', example: '09171234567' },
                    address: { type: 'string', example: 'Cebu City' },
                    assigned_agent_id: { type: 'integer', example: 1, description: 'Optional. The agent this client is assigned to.' }
                }, ['full_name']),
                responses: { 200: R('Client created'), 400: R('Rule broken (e.g. agent not found or archived)'), ...std }
            },
            get: {
                summary: 'List clients (shows assigned_agent_name)',
                description: STAFF,
                tags: ['Clients'],
                responses: { 200: R('Clients'), ...std }
            }
        },
        '/api/clients/archived': {
            get: {
                summary: 'List archived clients',
                description: STAFF,
                tags: ['Clients'],
                responses: { 200: R('Archived clients'), ...std }
            }
        },
        '/api/clients/{id}/archive': {
            put: {
                summary: 'Archive a client',
                description: STAFF + ' Blocked while the client has an active sale.',
                tags: ['Clients'],
                parameters: [idParam()],
                responses: { 200: R('Archived'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/clients/{id}/restore': {
            put: {
                summary: 'Restore an archived client',
                description: STAFF,
                tags: ['Clients'],
                parameters: [idParam()],
                responses: { 200: R('Restored'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/clients/{id}/assign-agent': {
            put: {
                summary: 'Assign a client to an agent (send agent_id: null to clear)',
                description: STAFF + ' The agent must exist and not be archived.',
                tags: ['Clients'],
                parameters: [idParam()],
                requestBody: obj({ agent_id: { type: 'integer', nullable: true, example: 1 } }, ['agent_id']),
                responses: { 200: R('Assigned'), 400: R('Rule broken'), 404: R('Client not found or archived'), ...std }
            }
        },

        // ---------------- Agents ----------------
        '/api/agents': {
            post: {
                summary: 'Create an agent record',
                description: STAFF,
                tags: ['Agents'],
                requestBody: obj({
                    name: { type: 'string', example: 'Maria Santos' },
                    contact_no: { type: 'string', example: '09181234567' },
                    address: { type: 'string', example: 'Mandaue City' }
                }, ['name']),
                responses: { 200: R('Agent created'), ...std }
            },
            get: {
                summary: 'List agents',
                description: STAFF,
                tags: ['Agents'],
                responses: { 200: R('Agents'), ...std }
            }
        },
        '/api/agents/archived': {
            get: {
                summary: 'List archived agents',
                description: STAFF,
                tags: ['Agents'],
                responses: { 200: R('Archived agents'), ...std }
            }
        },
        '/api/agents/{id}/archive': {
            put: {
                summary: 'Archive an agent',
                description: STAFF,
                tags: ['Agents'],
                parameters: [idParam()],
                responses: { 200: R('Archived'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/agents/{id}/restore': {
            put: {
                summary: 'Restore an archived agent',
                description: STAFF,
                tags: ['Agents'],
                parameters: [idParam()],
                responses: { 200: R('Restored'), 400: R('Rule broken'), ...std }
            }
        },

        // ---------------- Staff ----------------
        '/api/staff': {
            post: {
                summary: 'Create a staff member (handles lot visits)',
                description: STAFF,
                tags: ['Staff'],
                requestBody: obj({
                    full_name: { type: 'string', example: 'Pedro Reyes' },
                    contact_no: { type: 'string', example: '09191234567' },
                    position: { type: 'string', example: 'Site guide' }
                }, ['full_name']),
                responses: { 200: R('Staff created'), 400: R('Missing name'), ...std }
            },
            get: {
                summary: 'List active staff',
                description: STAFF,
                tags: ['Staff'],
                responses: { 200: R('Staff'), ...std }
            }
        },
        '/api/staff/archived': {
            get: {
                summary: 'List archived staff',
                description: STAFF,
                tags: ['Staff'],
                responses: { 200: R('Archived staff'), ...std }
            }
        },
        '/api/staff/{id}/archive': {
            put: {
                summary: 'Archive a staff member',
                description: STAFF,
                tags: ['Staff'],
                parameters: [idParam()],
                responses: { 200: R('Archived'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/staff/{id}/restore': {
            put: {
                summary: 'Restore an archived staff member',
                description: STAFF,
                tags: ['Staff'],
                parameters: [idParam()],
                responses: { 200: R('Restored'), 400: R('Rule broken'), ...std }
            }
        },

        // ---------------- Financials ----------------
        '/api/payments': {
            post: {
                summary: 'Record a client payment',
                description: STAFF,
                tags: ['Financials'],
                requestBody: obj({
                    sale_id: { type: 'integer', example: 1 },
                    schedule_id: { type: 'integer', example: 1 },
                    amount: { type: 'number', example: 100000 },
                    account_id: { type: 'integer', example: 2 }
                }, ['sale_id', 'schedule_id', 'amount', 'account_id']),
                responses: { 200: R('Payment recorded'), ...std }
            },
            get: {
                summary: 'List payments',
                description: STAFF,
                tags: ['Financials'],
                responses: { 200: R('Payments'), ...std }
            }
        },
        '/api/payments/reverse': {
            post: {
                summary: 'Reverse a payment (correction entry)',
                description: STAFF + ' A reason is required. The original entry stays in the ledger.',
                tags: ['Financials'],
                requestBody: obj({
                    payment_id: { type: 'integer', example: 1 },
                    reason: { type: 'string', example: 'Wrong amount entered' }
                }, ['payment_id', 'reason']),
                responses: { 200: R('Payment reversed'), ...std }
            }
        },
        '/api/expenses': {
            post: {
                summary: 'Record an expense (commission payments go here, category "commission")',
                description: STAFF,
                tags: ['Financials'],
                requestBody: obj({
                    category: { type: 'string', example: 'Office' },
                    amount: { type: 'number', example: 20000 },
                    description: { type: 'string', example: 'Supplies' },
                    account_id: { type: 'integer', example: 1 }
                }, ['category', 'amount', 'account_id']),
                responses: { 200: R('Expense recorded'), ...std }
            },
            get: {
                summary: 'List expenses',
                description: STAFF,
                tags: ['Financials'],
                responses: { 200: R('Expenses'), ...std }
            }
        },
        '/api/ledger/balances': {
            get: {
                summary: 'Cash on hand vs cash in bank',
                description: STAFF,
                tags: ['Financials'],
                responses: { 200: R('Current balances'), ...std }
            }
        },

        // ---------------- Documents ----------------
        '/api/documents/sale/{sale_id}': {
            get: {
                summary: 'Documents of a sale',
                description: STAFF,
                tags: ['Documents'],
                parameters: [idParam('sale_id')],
                responses: { 200: R('Documents'), ...std }
            }
        },
        '/api/documents/update': {
            put: {
                summary: 'Update a document (status, location, notes)',
                description: STAFF,
                tags: ['Documents'],
                requestBody: obj({
                    document_id: { type: 'integer', example: 1 },
                    status: { type: 'string', example: 'received' },
                    location: { type: 'string', example: 'Office cabinet 2' },
                    notes: { type: 'string', example: 'Original copy' }
                }, ['document_id']),
                responses: { 200: R('Document updated'), ...std }
            }
        },

        // ---------------- Reports ----------------
        '/api/reports/monthly-sales': {
            get: {
                summary: 'Monthly sales report',
                description: STAFF,
                tags: ['Reports'],
                responses: { 200: R('Report'), ...std }
            }
        },
        '/api/reports/agent-commissions': {
            get: {
                summary: 'Agent commissions report',
                description: STAFF,
                tags: ['Reports'],
                responses: { 200: R('Report'), ...std }
            }
        },

        // ---------------- Admin ----------------
        '/api/admin/purge-archive': {
            post: {
                summary: 'PERMANENTLY delete all archived records',
                description: ADMIN + ' Cannot be undone. The ledger is never deleted. You must send {"confirm":"DELETE"}.',
                tags: ['Admin'],
                requestBody: obj({ confirm: { type: 'string', example: 'DELETE' } }, ['confirm']),
                responses: { 200: R('Summary of what was deleted and what was kept'), 400: R('Missing confirm'), ...std }
            }
        },

        
                // ---------------- Admin: permanent delete of ONE archived record ----------------
        '/api/sales/{id}': {
            delete: {
                summary: 'PERMANENTLY delete one archived sale',
                description: ADMIN + ' Deletes its payments, schedules and documents too. The ledger is kept.',
                tags: ['Admin'], parameters: [idParam()],
                responses: { 200: R('Deleted'), 400: R('Not archived'), 404: R('Not found'), ...std }
            }
        },
        '/api/clients/{id}': {
            delete: {
                summary: 'PERMANENTLY delete one archived client',
                description: ADMIN + ' Blocked while the client has any sale.',
                tags: ['Admin'], parameters: [idParam()],
                responses: { 200: R('Deleted'), 400: R('Not archived, or still used'), 404: R('Not found'), ...std }
            }
        },
        '/api/agents/{id}': {
            delete: {
                summary: 'PERMANENTLY delete one archived agent',
                description: ADMIN + ' Blocked while the agent has sales or assigned clients.',
                tags: ['Admin'], parameters: [idParam()],
                responses: { 200: R('Deleted'), 400: R('Not archived, or still used'), 404: R('Not found'), ...std }
            }
        },
        '/api/staff/{id}': {
            delete: {
                summary: 'PERMANENTLY delete one archived staff member',
                description: ADMIN + ' Blocked while the staff member is recorded on a sale.',
                tags: ['Admin'], parameters: [idParam()],
                responses: { 200: R('Deleted'), 400: R('Not archived, or still used'), 404: R('Not found'), ...std }
            }
        },
        '/api/properties/{id}': {
            delete: {
                summary: 'PERMANENTLY delete one archived property (and its photos)',
                description: ADMIN + ' Blocked while the property has any sale.',
                tags: ['Admin'], parameters: [idParam()],
                responses: { 200: R('Deleted'), 400: R('Not archived, or still used'), 404: R('Not found'), ...std }
            }
        },
    }
};

module.exports = swaggerDocument;