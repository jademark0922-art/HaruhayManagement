// backend/config/swagger.js
const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'Haruhay Realty Management System API',
        version: '1.0.0',
        description: 'Enterprise API for Property Sales, Financial Ledgers, and Client Management. Built with Node.js, Express, and PostgreSQL.',
    },
    servers: [
        {
            url: 'http://localhost:3000',
            description: 'Local Development Server'
        }
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT'
            }
        }
    },
    security: [
        { bearerAuth: [] }
    ],
    paths: {
        '/api/login': {
            post: {
                summary: 'Login with Access Code',
                tags: ['Authentication'],
                security: [], // No token needed to login
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    code: { type: 'string', example: 'Haruahay-Admin-Secure-Key-2026!' }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: 'Returns JWT Token and Role' },
                    401: { description: 'Invalid Access Code' },
                    429: { description: 'Too many attempts' }
                }
            }
        },
        '/api/properties': {
            get: {
                summary: 'Get all active properties (with Search & Pagination)',
                tags: ['Properties'],
                parameters: [
                    { in: 'query', name: 'search', schema: { type: 'string' }, description: 'Search by location' },
                    { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
                    { in: 'query', name: 'limit', schema: { type: 'integer', default: 10 } }
                ],
                responses: {
                    200: { description: 'List of properties' }
                }
            },
            post: {
                summary: 'Create a new property',
                tags: ['Properties'],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    title_no: { type: 'string', example: 'TCT-12345' },
                                    location: { type: 'string', example: 'Cebu City' },
                                    area_sqm: { type: 'number', example: 500 },
                                    asking_price: { type: 'number', example: 1000000 }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: 'Property created successfully' }
                }
            }
        },
        '/api/sales': {
            post: {
                summary: 'Record a new sale (Generates payment schedules)',
                tags: ['Sales'],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    property_id: { type: 'integer', example: 1 },
                                    client_id: { type: 'integer', example: 1 },
                                    agent_id: { type: 'integer', example: 1 },
                                    sale_price: { type: 'number', example: 1200000 },
                                    commission_amount: { type: 'number', example: 50000 },
                                    payment_type: { type: 'string', example: 'installment' },
                                    term_months: { type: 'integer', example: 12 }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: 'Sale recorded successfully' }
                }
            }
        },
        '/api/payments': {
            post: {
                summary: 'Record a client payment',
                tags: ['Financials'],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    sale_id: { type: 'integer', example: 1 },
                                    schedule_id: { type: 'integer', example: 1 },
                                    amount: { type: 'number', example: 100000 },
                                    account_id: { type: 'integer', example: 2 }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: 'Payment recorded' }
                }
            }
        },
        '/api/ledger/balances': {
            get: {
                summary: 'View Cash on Hand vs Cash in Bank',
                tags: ['Financials'],
                responses: {
                    200: { description: 'Returns current balances' }
                }
            }
        }
    }
};

module.exports = swaggerDocument;