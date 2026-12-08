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
        version: '1.5.0',
        description: 'API for property sales, reservations, payments, the ledger, reports and archiving. Log in first, copy the token, click Authorize and paste it.'
    },
    servers: [{ url: 'http://localhost:5000', description: 'Local Development Server' }],
    components: {
        securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }
    },
    security: [{ bearerAuth: [] }],
    paths: {
        // ---------------- Health ----------------
        '/api/health': {
            get: {
                summary: 'Public health check',
                description: 'No token needed. Verifies API and database connectivity.',
                tags: ['Health'],
                security: [],
                responses: { 200: R('API and database are UP'), 503: R('Database is disconnected') }
            }
        },

        // ---------------- Authentication ----------------
        '/api/login': {
            post: {
                summary: 'Login with access code (admin or treasurer)',
                description: 'No token needed. Limited to a few failed tries per 15 minutes. Agents log in at /api/agent-auth/login.',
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

        // ---------------- Agent Sign Up ----------------
        '/api/agent-auth/signup': {
            post: {
                summary: 'Agent sign up (waits for admin approval)',
                description: 'No token needed. Creates a pending agent. Contact number must have 7 to 15 digits. Limited to a few tries per hour.',
                tags: ['Agent Sign Up'],
                security: [],
                requestBody: obj({
                    name: { type: 'string', example: 'Test Agent' },
                    address: { type: 'string', example: 'Cebu City' },
                    contact_no: { type: 'string', example: '09171234567' },
                    password: { type: 'string', example: 'test12345', description: '8 to 72 characters' }
                }, ['name', 'address', 'contact_no', 'password']),
                responses: { 201: R('Sign up received'), 400: R('Invalid input or already exists'), 429: R('Too many attempts') }
            }
        },
        '/api/agent-auth/login': {
            post: {
                summary: 'Agent login with contact number and password',
                description: 'No token needed. Returns 403 while the account is pending or rejected.',
                tags: ['Agent Sign Up'],
                security: [],
                requestBody: obj({
                    contact_no: { type: 'string', example: '09171234567' },
                    password: { type: 'string', example: 'test12345' }
                }, ['contact_no', 'password']),
                responses: { 200: R('Returns token and role'), 401: R('Wrong contact number or password'), 403: R('Pending or rejected'), 429: R('Too many attempts') }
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
                responses: { 200: R('Lot created'), 400: R('Rule broken (e.g. same block and lot already exists)'), 409: R('Title number already exists'), ...std }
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
                summary: 'Add photo(s) to a lot',
                description: STAFF + ' Supports multipart/form-data image uploads (field "photos", up to 10 images, max 10MB each) or JSON with an https:// file_url.',
                tags: ['Properties'],
                parameters: [idParam()],
                requestBody: {
                    required: true,
                    content: {
                        'multipart/form-data': {
                            schema: {
                                type: 'object',
                                required: ['photos'],
                                properties: {
                                    photos: { type: 'array', items: { type: 'string', format: 'binary' }, description: 'Up to 10 image files' },
                                    caption: { type: 'string', example: 'Front view' }
                                }
                            }
                        },
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['file_url'],
                                properties: {
                                    file_url: { type: 'string', example: 'https://example.com/lot1.jpg' },
                                    caption: { type: 'string', example: 'Front view' }
                                }
                            }
                        }
                    }
                },
                responses: { 200: R('Photo(s) added'), 400: R('Invalid file, URL or id'), 404: R('Property not found or archived'), ...std }
            }
        },
        '/api/properties/{id}/status': {
            put: {
                summary: 'Set lot status back to available',
                description: STAFF + ' Only "available" is allowed here. To reserve a lot, use POST /api/properties/{id}/reserve. "sold" is set only by recording a sale. Reopening a sold lot is admin only and needs the sale archived first.',
                tags: ['Properties'],
                parameters: [idParam()],
                requestBody: obj({ status: { type: 'string', enum: ['available'], example: 'available' } }, ['status']),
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

        // ---------------- Reservations ----------------
        '/api/properties/reservations': {
            get: {
                summary: 'List property reservations',
                description: STAFF,
                tags: ['Reservations'],
                parameters: [
                    { in: 'query', name: 'status', schema: { type: 'string', enum: ['active', 'cancelled', 'expired', 'converted'], default: 'active' }, description: 'Filter reservations by status' }
                ],
                responses: { 200: R('List of reservations'), 400: R('Invalid status filter'), ...std }
            }
        },
        '/api/properties/{id}/reservation': {
            get: {
                summary: 'Get active reservation for a lot (or null)',
                description: STAFF,
                tags: ['Reservations'],
                parameters: [idParam()],
                responses: { 200: R('Active reservation or null'), 400: R('Invalid property id'), ...std }
            }
        },
        '/api/properties/{id}/reserve': {
            post: {
                summary: 'Reserve a lot for a client',
                description: STAFF + ' Marks the lot reserved. If agent_id is omitted, uses the client\'s assigned agent.',
                tags: ['Reservations'],
                parameters: [idParam()],
                requestBody: obj({
                    client_id: { type: 'integer', example: 1 },
                    agent_id: { type: 'integer', nullable: true, example: 1 },
                    expires_at: { type: 'string', format: 'date-time', nullable: true, example: '2026-12-31T23:59:59Z' },
                    notes: { type: 'string', example: 'Client requested 7-day hold' }
                }, ['client_id']),
                responses: { 201: R('Lot reserved'), 400: R('Rule broken or invalid input'), ...std }
            }
        },
        '/api/properties/{id}/cancel-reservation': {
            put: {
                summary: 'Cancel the active reservation on a lot',
                description: STAFF + ' Marks the lot available again.',
                tags: ['Reservations'],
                parameters: [idParam()],
                responses: { 200: R('Reservation cancelled'), 400: R('Invalid id or no active reservation'), ...std }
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
                    payment_type: { type: 'string', enum: ['cash', 'installment'], example: 'installment' },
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
                summary: 'Archive a sale (sale_id in the body)',
                description: STAFF,
                tags: ['Sales'],
                requestBody: obj({ sale_id: { type: 'integer', example: 1 } }, ['sale_id']),
                responses: { 200: R('Archived'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/sales/{id}/archive': {
            put: {
                summary: 'Archive a sale (sale id in the URL)',
                description: STAFF,
                tags: ['Sales'],
                parameters: [idParam()],
                responses: { 200: R('Archived'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/sales/{id}/restore': {
            put: {
                summary: 'Restore an archived sale (sale id in the URL)',
                description: STAFF + ' The lot, client and agent must not be archived, and the lot must have no other active sale. The lot becomes sold again.',
                tags: ['Sales'],
                parameters: [idParam()],
                responses: { 200: R('Restored'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/sales/restore': {
            put: {
                summary: 'Restore an archived sale (sale_id in the body)',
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
                responses: { 200: R('Balance'), 400: R('Invalid sale id'), 404: R('Sale not found'), ...std }
            }
        },
        '/api/sales/{sale_id}/schedules': {
            get: {
                summary: 'Payment schedules of a sale (due dates, amounts, paid or pending)',
                description: STAFF,
                tags: ['Sales'],
                parameters: [idParam('sale_id')],
                responses: { 200: R('Schedules'), 400: R('Invalid sale id'), ...std }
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
                    assigned_agent_id: { type: 'integer', example: 1, description: 'Optional. The agent this client is assigned to (must be approved).' }
                }, ['full_name', 'contact_no']),
                responses: { 200: R('Client created'), 400: R('Rule broken (e.g. agent not found, archived or not approved)'), ...std }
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
                description: STAFF + ' The agent must exist, be approved and not be archived.',
                tags: ['Clients'],
                parameters: [idParam()],
                requestBody: obj({ agent_id: { type: 'integer', nullable: true, example: 1 } }, ['agent_id']),
                responses: { 200: R('Assigned'), 400: R('Rule broken'), 404: R('Client not found or archived'), ...std }
            }
        },

        // ---------------- Agents ----------------
        '/api/agents/me': {
            get: {
                summary: 'Logged-in agent dashboard (own profile, assigned clients, sold properties)',
                description: 'Roles: agent only. Enforced by PostgreSQL RLS.',
                tags: ['Agents'],
                responses: { 200: R('Agent profile, assigned clients and sold properties'), 400: R('Invalid agent id'), ...std }
            }
        },
        '/api/agents': {
            get: {
                summary: 'List approved agents',
                description: STAFF,
                tags: ['Agents'],
                responses: { 200: R('Agents'), ...std }
            }
        },
        '/api/agents/{id}': {
            put: {
                summary: 'Update an agent (name, contact number, address)',
                description: STAFF,
                tags: ['Agents'],
                parameters: [idParam()],
                requestBody: obj({
                    name: { type: 'string', example: 'Test Agent' },
                    contact_no: { type: 'string', example: '09171234567' },
                    address: { type: 'string', example: 'Cebu City' }
                }, ['name', 'contact_no']),
                responses: { 200: R('Agent updated'), 400: R('Invalid input'), 404: R('Agent not found or archived'), 409: R('Contact number already used'), ...std }
            },
            delete: {
                summary: 'PERMANENTLY delete one archived agent',
                description: ADMIN + ' Blocked while the agent has sales or assigned clients.',
                tags: ['Admin'], parameters: [idParam()],
                responses: { 200: R('Deleted'), 400: R('Not archived, or still used'), 404: R('Not found'), ...std }
            }
        },
        '/api/agents/pending': {
            get: {
                summary: 'List agents waiting for approval',
                description: ADMIN,
                tags: ['Agents'],
                responses: { 200: R('Pending agents'), ...std }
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
        '/api/agents/{id}/approve': {
            put: {
                summary: 'Approve a pending agent',
                description: ADMIN,
                tags: ['Agents'],
                parameters: [idParam()],
                responses: { 200: R('Approved'), 400: R('Not found or not pending'), ...std }
            }
        },
        '/api/agents/{id}/reject': {
            put: {
                summary: 'Reject a pending agent',
                description: ADMIN,
                tags: ['Agents'],
                parameters: [idParam()],
                responses: { 200: R('Rejected'), 400: R('Not found or not pending'), ...std }
            }
        },
        '/api/agents/{id}/password': {
            put: {
                summary: 'Set a new password for an agent',
                description: ADMIN,
                tags: ['Agents'],
                parameters: [idParam()],
                requestBody: obj({ password: { type: 'string', example: 'newpass123', description: '8 to 72 characters' } }, ['password']),
                responses: { 200: R('Password set'), 400: R('Invalid password or agent'), ...std }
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
                description: STAFF + ' Schedule id is optional (leave it out for an advance payment).',
                tags: ['Financials'],
                requestBody: obj({
                    sale_id: { type: 'integer', example: 1 },
                    schedule_id: { type: 'integer', example: 1 },
                    amount: { type: 'number', example: 100000 },
                    account_id: { type: 'integer', example: 2 }
                }, ['sale_id', 'amount', 'account_id']),
                responses: { 200: R('Payment recorded'), 400: R('Rule broken (e.g. overpayment)'), ...std }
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
                responses: { 200: R('Payment reversed'), 400: R('Rule broken'), ...std }
            }
        },
        '/api/expenses': {
            post: {
                summary: 'Record an expense (commission payments go here, category "commission")',
                description: STAFF,
                tags: ['Financials'],
                requestBody: obj({
                    category: { type: 'string', enum: ['salary', 'commission', 'operational'], example: 'operational' },
                    amount: { type: 'number', example: 20000 },
                    description: { type: 'string', example: 'Supplies' },
                    account_id: { type: 'integer', example: 1 }
                }, ['category', 'amount', 'account_id']),
                responses: { 200: R('Expense recorded'), 400: R('Rule broken'), ...std }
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
                summary: 'Cash on hand vs cash in bank (with current balance)',
                description: STAFF,
                tags: ['Financials'],
                responses: { 200: R('Current balances'), ...std }
            }
        },
        '/api/ledger/accounts': {
            get: {
                summary: 'List cash accounts (id and name, for dropdowns)',
                description: STAFF,
                tags: ['Financials'],
                responses: { 200: R('Cash accounts'), ...std }
            }
        },

        // ---------------- Documents ----------------
        '/api/documents/sale/{sale_id}': {
            get: {
                summary: 'Documents of a sale',
                description: STAFF,
                tags: ['Documents'],
                parameters: [idParam('sale_id')],
                responses: { 200: R('Documents'), 400: R('Invalid sale id'), ...std }
            }
        },
        '/api/documents/update': {
            put: {
                summary: 'Update a document (status, location, notes)',
                description: STAFF + ' Fields you leave out stay unchanged.',
                tags: ['Documents'],
                requestBody: obj({
                    document_id: { type: 'integer', example: 1 },
                    status: { type: 'string', enum: ['Pending', 'In Progress', 'Complete'], example: 'In Progress' },
                    location: { type: 'string', example: 'Office cabinet 2' },
                    notes: { type: 'string', example: 'Original copy' }
                }, ['document_id']),
                responses: { 200: R('Document updated'), 400: R('Invalid id or document not found'), ...std }
            }
        },

        // ---------------- Reports ----------------
        '/api/reports/summary': {
            get: {
                summary: 'Dashboard numbers: pending documents, schedules due in 7 days, this month expenses',
                description: STAFF,
                tags: ['Reports'],
                responses: { 200: R('Summary'), ...std }
            }
        },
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
        '/api/reports/sales': {
            get: {
                summary: 'Detailed sales report (supports optional date range)',
                description: STAFF,
                tags: ['Reports'],
                parameters: [
                    { in: 'query', name: 'from', schema: { type: 'string', format: 'date', example: '2026-01-01' }, description: 'Start date (YYYY-MM-DD, alias: start_date)' },
                    { in: 'query', name: 'to', schema: { type: 'string', format: 'date', example: '2026-12-31' }, description: 'End date (YYYY-MM-DD, alias: end_date)' }
                ],
                responses: { 200: R('Sales rows and totals summary'), ...std }
            }
        },
        '/api/reports/collections': {
            get: {
                summary: 'Collections / payments report (supports optional date range)',
                description: STAFF,
                tags: ['Reports'],
                parameters: [
                    { in: 'query', name: 'from', schema: { type: 'string', format: 'date', example: '2026-01-01' }, description: 'Start date (YYYY-MM-DD, alias: start_date)' },
                    { in: 'query', name: 'to', schema: { type: 'string', format: 'date', example: '2026-12-31' }, description: 'End date (YYYY-MM-DD, alias: end_date)' }
                ],
                responses: { 200: R('Payment rows and total collected summary'), ...std }
            }
        },
        '/api/reports/expenses': {
            get: {
                summary: 'Expenses report (supports optional date range)',
                description: STAFF,
                tags: ['Reports'],
                parameters: [
                    { in: 'query', name: 'from', schema: { type: 'string', format: 'date', example: '2026-01-01' }, description: 'Start date (YYYY-MM-DD, alias: start_date)' },
                    { in: 'query', name: 'to', schema: { type: 'string', format: 'date', example: '2026-12-31' }, description: 'End date (YYYY-MM-DD, alias: end_date)' }
                ],
                responses: { 200: R('Expense rows and total expenses summary'), ...std }
            }
        },
        '/api/reports/inventory': {
            get: {
                summary: 'Property inventory report',
                description: STAFF,
                tags: ['Reports'],
                responses: { 200: R('Active properties with photo counts and inventory summary'), ...std }
            }
        },

        // ---------------- Admin ----------------
        '/api/admin/audit-logs': {
            get: {
                summary: 'List paginated audit logs',
                description: ADMIN,
                tags: ['Admin'],
                parameters: [
                    { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
                    { in: 'query', name: 'limit', schema: { type: 'integer', default: 50, maximum: 200 } }
                ],
                responses: { 200: R('Paginated audit.change_log entries'), ...std }
            }
        },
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
            put: {
                summary: 'Update a client (name, contact, address, assigned agent)',
                description: STAFF + ' Leave assigned_agent_id out to keep the current agent, or send null to clear it. Archived clients cannot be edited.',
                tags: ['Clients'],
                parameters: [idParam()],
                requestBody: obj({
                    full_name: { type: 'string', example: 'Juan Dela Cruz' },
                    contact_no: { type: 'string', example: '09171234567' },
                    address: { type: 'string', example: 'Cebu City' },
                    assigned_agent_id: { type: 'integer', nullable: true, example: 1 }
                }, ['full_name']),
                responses: { 200: R('Updated client'), 400: R('Rule broken'), 404: R('Client not found or archived'), ...std }
            },
            delete: {
                summary: 'PERMANENTLY delete one archived client',
                description: ADMIN + ' Blocked while the client has any sale.',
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