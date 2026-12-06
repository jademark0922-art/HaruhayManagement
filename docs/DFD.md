# Haruhay Realty Management System — Data Flow Diagrams (DFD)

This document presents the **Level 0**, **Level 1**, and **Level 2** Data Flow Diagrams for the **Haruhay Realty Management System** (`Express` + `PostgreSQL` on `Supabase`), derived strictly from the backend source code (`backend/server.js`, `backend/routes/`, `backend/controllers/`, `backend/middleware/auth.js`, `backend/config/db.js`, `backend/config/swagger.js`) and database migrations (`database/01`–`17`, `backend/database.dbml`).

---

## Global Data Store & Process Reference

### Data Stores

| ID | Table Name | Description |
| :--- | :--- | :--- |
| **D1** | `app.agents` | Real estate agents (including sign-up status, `password_hash`, `approved_at`, `is_archived`) |
| **D2** | `app.staff` | Office staff who handle lot visits (`is_archived` soft delete, no login) |
| **D3** | `app.clients` | Property buyers and optional `assigned_agent_id` |
| **D4** | `app.properties` | Land/lot listings (`title_no`, `block_no`, `lot_no`, `status`, `is_archived`) |
| **D5** | `app.property_photos` | Public image URLs and captions linked to properties |
| **D6** | `app.reservations` | Lot reservations (`active`, `cancelled`, `expired`, `converted`) |
| **D7** | `app.sales` | Recorded property sales linking property, client, agent, and staff |
| **D8** | `app.payment_schedules` | Auto-generated monthly amortization schedules for installment sales |
| **D9** | `app.payments` | Client payments and negative reversal entries (`reversal_of`, `reversal_reason`) |
| **D10** | `app.ledger_entries` | Append-only immutable financial ledger (`payment`, `expense`, `transfer`) |
| **D11** | `app.cash_accounts` | Cash buckets (`Cash on Hand`, `Cash in Bank`) |
| **D12** | `app.expenses` | Business expenses (`salary`, `commission`, `operational`) |
| **D13** | `app.documents` | Legal document checklist per sale (`Deed of Sale`, `BIR eCAR`, `Land Title Transfer`, `Tax Declaration`) |
| **D14** | `app.blacklisted_tokens` | Invalidated JWTs from `/api/logout` (cleaned hourly) |
| **D15** | `audit.change_log` | Append-only audit trail populated by PostgreSQL triggers and reversal logging |

### Top-Level Process Numbering

| Process ID | Name |
| :--- | :--- |
| **1.0** | Authentication & Session Management |
| **2.0** | Agent Registration & Onboarding |
| **3.0** | Agent Management & Dashboard (`3.1` Agent Dashboard) |
| **4.0** | Staff, Client & Property Management (`4.1` Property Listing View / Reopen Sold Property) |
| **5.0** | Property Reservations |
| **6.0** | Sales Processing |
| **7.0** | Payments & Ledger Posting |
| **8.0** | Expenses & Cash Account Balances |
| **9.0** | Document Tracking |
| **10.0** | Reporting & Analytics |
| **11.0** | Admin Data Purge, Permanent Delete & Audit Logs |

---

## 1. Level 0 — Context Diagram

![Level 0 Context Diagram](images/dfd_level0_context.png)

```mermaid
flowchart LR
    PV["Public Visitor"]
    AG["Agent"]
    AD["Admin"]
    TR["Treasurer"]
    SS["Supabase Storage"]
    SYS("0.0 Haruhay Realty Management System")

    PV -->|Agent Sign-Up Details| SYS
    SYS -->|Sign-Up Confirmation| PV

    AG -->|Login Credentials, Logout Token and Listing Queries| SYS
    SYS -->|JWT Token, Agent Dashboard and Limited Lot Listings| AG

    AD -->|Access Code, Approvals, Purge Commands and Queries| SYS
    SYS -->|JWT Token, Audit Logs, Purge Summary and Reports| AD

    TR -->|Access Code, Sales, Payments, Expenses and Queries| SYS
    SYS -->|JWT Token, Ledger Balances, Schedules and Reports| TR

    SYS -->|Property Photo Binary| SS
    SS -->|Public Photo URL| SYS
```

| Process | Inputs | Outputs | Data Stores Read / Written | Roles Allowed |
| :--- | :--- | :--- | :--- | :--- |
| **0.0 Haruhay Realty Management System** | Agent Sign-Up Details; Login Credentials, Logout Token and Listing Queries; Access Code, Approvals, Purge Commands and Queries; Access Code, Sales, Payments, Expenses and Queries; Public Photo URL | Sign-Up Confirmation; JWT Token, Agent Dashboard and Limited Lot Listings; JWT Token, Audit Logs, Purge Summary and Reports; JWT Token, Ledger Balances, Schedules and Reports; Property Photo Binary | All data stores (D1–D15) internally | Public (health, signup, login), Agent, Treasurer, Admin |

---

## 2. Level 1 — Simplified Overview (Grouped Flows)

![Level 1 Simplified Overview](images/dfd_level1_overview.png)

```mermaid
flowchart LR
    PV["Public Visitor"]
    AG["Agent"]
    AT["Admin / Treasurer"]
    SS["Supabase Storage"]

    P12("1.0-2.0 Auth and Agent Onboarding (Approve/Reset: Admin Only)")
    P34("3.0-4.0 Master Data and Listings (Reopen Sold: Admin Only)")
    P5("5.0 Property Reservations")
    P69("6.0 Sales and 9.0 Document Tracking")
    P78("7.0-8.0 Financials and Ledger")
    P10("10.0 Reporting and Analytics")
    P11("11.0 Admin Purge, Delete and Audit (Admin Only)")

    D1[("D1 | agents")]
    D2[("D2 | staff")]
    D3[("D3 | clients")]
    D4[("D4 | properties")]
    D5[("D5 | property_photos")]
    D6[("D6 | reservations")]
    D7[("D7 | sales")]
    D8[("D8 | payment_schedules")]
    D9[("D9 | payments")]
    D10[("D10 | ledger_entries")]
    D12[("D12 | expenses")]
    D13[("D13 | documents")]
    D15[("D15 | audit.change_log")]

    PV -->|Sign-Up Data| P12
    P12 -->|Sign-Up Status| PV
    AG -->|Login and Logout| P12
    P12 -->|Agent JWT| AG
    AT -->|Access Code, Approvals and Reset| P12
    P12 -->|Staff JWT and Pending List| AT
    P12 -->|Agent Records| D1

    AG -->|Dashboard and Lot Queries| P34
    P34 -->|Dashboard and Limited Lots| AG
    AT -->|Staff, Client and Lot Data| P34
    P34 -->|Master Data Lists| AT
    P34 -->|Photo Binary| SS
    SS -->|Public Photo URL| P34
    P34 -->|Agent Records| D1
    D1 -->|Agent Records| P34
    P34 -->|Staff Records| D2
    P34 -->|Client Records| D3
    P34 -->|Property Records| D4
    P34 -->|Photo URLs| D5
    D7 -->|Agent Sale Links| P34

    AT -->|Reservation Requests| P5
    P5 -->|Reservation Status| AT
    D1 -->|Approved Agent Check| P5
    D3 -->|Client Check| P5
    D7 -->|Active Sale Check| P5
    P5 -->|Reservation Records| D6
    P5 -->|Reserved or Available Status| D4

    AT -->|Sale and Doc Updates| P69
    P69 -->|Sale, Schedule and Doc Status| AT
    D1 -->|Agent Check| P69
    D2 -->|Staff Check| P69
    D3 -->|Client Check| P69
    P69 -->|Sale Records| D7
    P69 -->|Installment Schedules| D8
    P69 -->|Document Checklist| D13
    D13 -->|Document Checklist| P69
    P69 -->|Sold Status| D4
    P69 -->|Converted Reservation| D6

    AT -->|Payment, Reversal and Expense Data| P78
    P78 -->|Receipts and Balances| AT
    D7 -->|Sale Check| P78
    P78 -->|Payment Records| D9
    P78 -->|Paid Schedule Status| D8
    P78 -->|Expense Records| D12
    D12 -->|Expense Records| P78
    P78 -->|Ledger Entries| D10
    D10 -->|Ledger Entries| P78

    AT -->|Report Filters| P10
    P10 -->|Financial and Inventory Reports| AT
    D1 -->|Agent Data| P10
    D4 -->|Inventory Data| P10
    D5 -->|Photo Counts| P10
    D7 -->|Sales Data| P10
    D8 -->|Due Schedules| P10
    D9 -->|Collections Data| P10
    D12 -->|Expense Data| P10
    D13 -->|Pending Docs| P10

    AT -->|Purge, Delete and Audit Queries| P11
    P11 -->|Purge Summary and Audit Logs| AT
    P11 -->|Purge Unused Archived Rows| D1
    P11 -->|Purge Unused Archived Rows| D2
    P11 -->|Purge Unused Archived Rows| D3
    P11 -->|Purge Unused Archived Rows| D4
    P11 -->|Purge Unused Archived Photos| D5
    P11 -->|Cascade Delete Reservations| D6
    P11 -->|Purge Archived Sales| D7
    P11 -->|Purge Archived Schedules| D8
    P11 -->|Purge Archived Payments| D9
    P11 -->|Purge Archived Documents| D13
    P11 -->|Audit Entries| D15
    D15 -->|Audit Change Records| P11
```

> **Note:** `D11 | cash_accounts` and `D14 | blacklisted_tokens` are omitted from the high-level overview to keep the diagram within 25 nodes; both appear explicitly in the role-specific Level 1 views and Level 2 diagrams below.

| Process | Inputs | Outputs | Data Stores Read / Written | Roles Allowed |
| :--- | :--- | :--- | :--- | :--- |
| **1.0–2.0 Auth & Agent Onboarding** | Sign-Up Data; Login/Logout Credentials; Access Codes, Approvals & Password Resets | Sign-Up Status; Agent & Staff JWT Tokens; Pending Agent List | D1 (read/write) | Public (signup/login), Agent, Treasurer, Admin (**Approve/Reject/Reset: Admin only**) |
| **3.0–4.0 Master Data & Listings** | Dashboard & Lot Queries; Staff, Client, Agent & Property Data; Public Photo URL; Agent Sale Links | Dashboard & Limited Lots; Master Data Lists; Photo Binary | D7 (read), D1, D2, D3, D4, D5 (read/write) | Admin, Treasurer (**Reopen sold lot: Admin only**); Agent (`GET /properties`, `GET /agents/me`) |
| **5.0 Property Reservations** | Reservation Requests (`reserve`, `cancel`, `list`, `get`) | Reservation Status | D1, D3, D7 (read), D4, D6 (read/write) | Admin, Treasurer (auto-expiry runs on server timer) |
| **6.0 Sales & 9.0 Document Tracking** | Sale Creation/Archive/Restore Requests; Document Status Updates | Sale, Schedule & Document Status | D1, D2, D3 (read), D4, D6, D7, D8, D13 (read/write) | Admin, Treasurer |
| **7.0–8.0 Financials & Ledger** | Payment, Reversal & Expense Requests | Payment Receipts & Account Balances | D7 (read), D8, D9, D10, D12 (read/write) | Admin, Treasurer |
| **10.0 Reporting & Analytics** | Report Filters (`from`, `to`) | Financial, Commission, Document & Inventory Reports | D1, D4, D5, D7, D8, D9, D12, D13 (read) | Admin, Treasurer |
| **11.0 Admin Purge, Delete & Audit** | Purge Confirmation, Single-Record Delete IDs, Audit Queries | Purge Summary, Deletion Confirmation, Paginated Audit Logs | D1–D9, D13 (delete archived), D15 (read/write) | Admin only |

---

## 3. Level 1(a) — Agent / Public Visitor View

![Level 1(a) Agent and Public Visitor View](images/dfd_level1a_agent_public.png)

```mermaid
flowchart LR
    PV["Public Visitor"]
    AG["Agent"]

    P1("1.0 Auth and Session")
    P2("2.0 Agent Sign-Up")
    P31("3.1 Agent Dashboard")
    P41("4.1 Property Listing View")

    D1[("D1 | agents")]
    D3[("D3 | clients")]
    D4[("D4 | properties")]
    D5[("D5 | property_photos")]
    D7[("D7 | sales")]
    D14[("D14 | blacklisted_tokens")]
    D15[("D15 | audit.change_log")]

    PV -->|Registration Form| P2
    P2 -->|Pending Sign-Up Confirmation| PV
    P2 -->|New Pending Agent Record| D1
    P2 -->|Sanitized Agent Audit Record| D15

    AG -->|Contact No and Password| P1
    AG -->|Logout Bearer Token| P1
    D1 -->|Agent Auth Record| P1
    D14 -->|Blacklist Check| P1
    P1 -->|Agent JWT Token| AG
    P1 -->|Logged-Out Token| D14

    AG -->|Dashboard Request| P31
    D1 -->|Own Agent Profile| P31
    D3 -->|Assigned Clients| P31
    D7 -->|Agent Sale Links| P31
    D4 -->|Sold Property Details| P31
    P31 -->|Agent Dashboard Payload| AG

    AG -->|Search, Block, Status and Page Filters| P41
    D4 -->|Active Lot Listings| P41
    D5 -->|Lot Photo URLs| P41
    P41 -->|Limited Lot List| AG
```

| Process | Inputs | Outputs | Data Stores Read / Written | Roles Allowed |
| :--- | :--- | :--- | :--- | :--- |
| **1.0 Auth & Session** | Contact No & Password (`POST /api/agent-auth/login`); Logout Bearer Token (`POST /api/logout`) | Agent JWT Token; Blacklisted Token Entry | D1 (`fn_agent_for_login`, `fn_agent_is_active` read), D14 (read/write) | Public (login), Agent (logout) |
| **2.0 Agent Sign-Up** | Registration Form (`POST /api/agent-auth/signup`: name, address, contact_no, password) | Pending Sign-Up Confirmation | D1 (`sp_agent_signup` write), D15 (write via `trg_agents_audit`, excluding `password_hash`) | Public Visitor |
| **3.1 Agent Dashboard** | Dashboard Request (`GET /api/agents/me`) | Agent Dashboard Payload (profile, assigned clients, sold properties) | D1, D3, D7, D4 (read; `getMyAgentDashboard` calls `executeSecureQuery(req.role, ..., [agentId], agentId)` with `req.role === 'agent'` and `agentId` from the JWT, enforcing `app.current_agent_id` PostgreSQL RLS policies `agents_read_self`, `clients_read_own`, and `sales_read_own`) | Agent only |
| **4.1 Property Listing View** | Search, Block, Status & Page Filters (`GET /api/properties`) | Limited Lot List (`id`, `location`, `block_no`, `lot_no`, `description`, `asking_price`, `status`, `photos`; `title_no` hidden) | D4, D5 (read) | Agent (and Staff) |

---

## 4. Level 1(b) — Admin / Treasurer View

![Level 1(b) Admin and Treasurer View](images/dfd_level1b_admin_treasurer.png)

```mermaid
flowchart LR
    AT["Admin / Treasurer"]
    SS["Supabase Storage"]

    P1("1.0 Auth and Session")
    P3("3.0 Agent Mgmt")
    P4("4.0 Staff, Client and Property Mgmt (Reopen Sold: Admin Only)")
    P5("5.0 Property Reservations")
    P6("6.0 Sales Processing")
    P7("7.0 Payments and Ledger")
    P8("8.0 Expenses and Balances")
    P9("9.0 Document Tracking")
    P10("10.0 Reporting")

    D1[("D1 | agents")]
    D2[("D2 | staff")]
    D3[("D3 | clients")]
    D4[("D4 | properties")]
    D5[("D5 | property_photos")]
    D6[("D6 | reservations")]
    D7[("D7 | sales")]
    D8[("D8 | payment_schedules")]
    D9[("D9 | payments")]
    D10[("D10 | ledger_entries")]
    D11[("D11 | cash_accounts")]
    D12[("D12 | expenses")]
    D13[("D13 | documents")]
    D14[("D14 | blacklisted_tokens")]

    AT -->|Access Code or Logout Token| P1
    D14 -->|Blacklist Check| P1
    P1 -->|Staff JWT or Logout Confirmation| AT
    P1 -->|Blacklisted Token| D14

    AT -->|Agent Update, Archive and Restore| P3
    P3 -->|Agent Lists| AT
    D1 -->|Agent Records| P3
    P3 -->|Updated Agent Records| D1

    AT -->|Staff, Client and Property Requests| P4
    P4 -->|Staff, Client and Lot Lists| AT
    P4 -->|Photo Binary| SS
    SS -->|Public Photo URL| P4
    D1 -->|Assigned Agent Check| P4
    P4 -->|Staff Records| D2
    P4 -->|Client Records| D3
    P4 -->|Property Records| D4
    P4 -->|Photo URL Records| D5

    AT -->|Reserve, Cancel and Query| P5
    P5 -->|Reservation Details| AT
    D1 -->|Agent Check| P5
    D3 -->|Client Check| P5
    D7 -->|Sale Check| P5
    P5 -->|Reservation Records| D6
    P5 -->|Lot Status Updates| D4

    AT -->|Sale Create, Archive, Restore and Queries| P6
    P6 -->|Sale, Balance and Schedule Data| AT
    D1 -->|Agent Check| P6
    D2 -->|Staff Check| P6
    D3 -->|Client Check| P6
    D9 -->|Payment Totals| P6
    P6 -->|Sale Records| D7
    P6 -->|Installment Schedules| D8
    P6 -->|Default Checklist| D13
    P6 -->|Sold Status| D4
    P6 -->|Converted Reservation| D6

    AT -->|Payment and Reversal Requests| P7
    P7 -->|Payment Lists and Confirmations| AT
    D7 -->|Sale Check| P7
    D11 -->|Cash Account Check| P7
    P7 -->|Payment and Reversal Rows| D9
    P7 -->|Updated Schedule Status| D8
    P7 -->|Payment Ledger Entries| D10

    AT -->|Expense and Balance Requests| P8
    P8 -->|Expense Lists and Account Balances| AT
    D12 -->|Expense Records| P8
    P8 -->|Expense Records| D12
    D10 -->|Ledger Balance Data| P8
    P8 -->|Expense Ledger Entries| D10
    D11 -->|Cash Account List| P8

    AT -->|Document Query and Update| P9
    P9 -->|Document Checklist| AT
    D13 -->|Sale Documents| P9
    P9 -->|Updated Document Status| D13

    AT -->|Report Queries| P10
    P10 -->|Dashboard and Analytical Reports| AT
    D1 -->|Agent Data| P10
    D2 -->|Staff Data| P10
    D3 -->|Client Data| P10
    D4 -->|Inventory Data| P10
    D5 -->|Photo Counts| P10
    D7 -->|Sales Data| P10
    D8 -->|Due Schedules| P10
    D9 -->|Collections Data| P10
    D11 -->|Account Names| P10
    D12 -->|Expense Data| P10
    D13 -->|Pending Docs| P10
```

| Process | Inputs | Outputs | Data Stores Read / Written | Roles Allowed |
| :--- | :--- | :--- | :--- | :--- |
| **1.0 Auth & Session** | Access Code (`POST /api/login`); Logout Bearer Token (`POST /api/logout`) | Staff JWT Token; Logout Confirmation | D14 (read/write) | Admin, Treasurer |
| **3.0 Agent Mgmt** | Agent Update (`PUT /api/agents/:id`), Archive/Restore, List Active/Archived | Agent Lists & Update Confirmation | D1 (read/write) | Admin, Treasurer |
| **4.0 Staff, Client & Property Mgmt** | Staff CRUD/Archive/Restore; Client CRUD/Assign/Archive/Restore; Property Create/Photo/Status/Archive/Restore; Public Photo URL | Staff, Client & Lot Lists; Photo Binary to Supabase Storage | D1 (read), D2, D3, D4, D5 (read/write) | Admin, Treasurer (**Reopen sold lot: Admin only**) |
| **5.0 Property Reservations** | Reserve, Cancel, Get Active, List Reservations | Reservation Details & Status | D1, D3, D7 (read), D4, D6 (read/write) | Admin, Treasurer |
| **6.0 Sales Processing** | Create Sale, List Active/Archived, Archive/Restore, Balance & Schedule Queries | Sale, Balance & Schedule Data | D1, D2, D3, D9 (read), D4, D6, D7, D8, D13 (read/write) | Admin, Treasurer |
| **7.0 Payments & Ledger** | Record Payment, List Payments, Reverse Payment | Payment Lists & Confirmations | D7, D11 (read), D8, D9, D10 (read/write) | Admin, Treasurer |
| **8.0 Expenses & Balances** | Record Expense, List Expenses, Balance & Account Queries | Expense Lists & Account Balances | D11 (read), D10, D12 (read/write) | Admin, Treasurer |
| **9.0 Document Tracking** | Sale Document Query (`GET /sale/:sale_id`), Document Update (`PUT /update`) | Document Checklist & Update Confirmation | D13 (read/write) | Admin, Treasurer |
| **10.0 Reporting** | Report Queries (`summary`, `monthly-sales`, `agent-commissions`, `sales`, `collections`, `expenses`, `inventory`) | Dashboard & Analytical Reports | D1, D2, D3, D4, D5, D7, D8, D9, D11, D12, D13 (read) | Admin, Treasurer |

---

## 5. Level 1(c) — Admin-Only View

![Level 1(c) Admin-Only View](images/dfd_level1c_admin_only.png)

```mermaid
flowchart LR
    AD["Admin"]

    P1("1.0 Auth and Session - Admin")
    P2("2.0 Agent Approval and Password Reset")
    P41("4.1 Reopen Sold Property - Admin Only")
    P111("11.1 Purge All Archived Data")
    P112("11.2 Permanent Single-Record Delete")
    P113("11.3 Audit Log Viewing")

    D1[("D1 | agents")]
    D2[("D2 | staff")]
    D3[("D3 | clients")]
    D4[("D4 | properties")]
    D5[("D5 | property_photos")]
    D6[("D6 | reservations")]
    D7[("D7 | sales")]
    D8[("D8 | payment_schedules")]
    D9[("D9 | payments")]
    D13[("D13 | documents")]
    D14[("D14 | blacklisted_tokens")]
    D15[("D15 | audit.change_log")]

    AD -->|Admin Access Code or Logout Token| P1
    D14 -->|Blacklist Check| P1
    P1 -->|Admin JWT Token| AD
    P1 -->|Blacklisted Token| D14

    AD -->|Pending Query, Approve, Reject or Password| P2
    P2 -->|Pending Agents and Action Status| AD
    P2 -->|Approved, Rejected or Password Hash| D1
    P2 -->|Agent Audit Entry| D15

    AD -->|Set Sold Property Available Request| P41
    P41 -->|Property Reopened Confirmation| AD
    D7 -->|Active Sale Check| P41
    P41 -->|Available Status| D4
    P41 -->|Property Audit Entry| D15

    AD -->|Purge Confirmation DELETE| P111
    P111 -->|Deleted and Kept Counts Summary| AD
    P111 -->|Purge Archived Rows| D7
    P111 -->|Purge Archived Rows| D9
    P111 -->|Purge Archived Rows| D8
    P111 -->|Purge Archived Rows| D13
    P111 -->|Purge Unused Archived Rows| D4
    P111 -->|Purge Unused Archived Photos| D5
    P111 -->|Cascade Delete Reservations| D6
    P111 -->|Purge Unused Archived Rows| D3
    P111 -->|Purge Unused Archived Rows| D1
    P111 -->|Purge Unused Archived Rows| D2
    P111 -->|Audit Entries| D15

    AD -->|Single Archived Record Delete ID| P112
    P112 -->|Permanent Delete Confirmation| AD
    P112 -->|Single Archived Row Delete| D7
    P112 -->|Single Archived Row Delete| D9
    P112 -->|Single Archived Row Delete| D8
    P112 -->|Single Archived Row Delete| D13
    P112 -->|Single Archived Row Delete| D4
    P112 -->|Single Archived Row Delete| D5
    P112 -->|Cascade Delete Reservations| D6
    P112 -->|Single Archived Row Delete| D3
    P112 -->|Single Archived Row Delete| D1
    P112 -->|Single Archived Row Delete| D2
    P112 -->|Audit Entries| D15

    AD -->|Limit and Offset Parameters| P113
    D15 -->|Audit Change Records| P113
    P113 -->|Paginated Audit Logs| AD
```

| Process | Inputs | Outputs | Data Stores Read / Written | Roles Allowed |
| :--- | :--- | :--- | :--- | :--- |
| **1.0 Auth & Session (Admin)** | Admin Access Code; Logout Token | Admin JWT Token | D14 (read/write) | Admin only |
| **2.0 Agent Approval & Password Reset** | Pending Query (`GET /agents/pending`), Approve/Reject (`PUT /approve`, `/reject`), New Password (`PUT /password`) | Pending Agents List & Action Status | D1 (read/write), D15 (write via trigger) | Admin only |
| **4.1 Reopen Sold Property (Admin Only)** | `PUT /api/properties/:id/status` (`available` when `old = 'sold'`) | Property Reopened Confirmation | D7 (read active sale check), D4 (read/write), D15 (write via trigger) | Admin only |
| **11.1 Purge All Archived Data** | `POST /api/admin/purge-archive` (`confirm: "DELETE"`) | Deleted & Kept-In-Use Summary | D1–D5, D7–D9, D13 (delete archived), D6 (cascade delete on property/client purge), D15 (write via trigger; **never deleted**); **D10 ledger never deleted** | Admin only |
| **11.2 Permanent Single-Record Delete** | `DELETE /api/sales\|clients\|agents\|staff\|properties/:id` | Permanent Delete Confirmation | D1–D5, D7–D9, D13 (delete single archived record), D6 (cascade delete on property/client delete), D15 (write via trigger) | Admin only |
| **11.3 Audit Log Viewing** | `GET /api/admin/audit-logs` (`limit`, `offset`) | Paginated Audit Logs | D15 (read) | Admin only |

---

## 6. Level 2 — Process 6.0: Sales Processing

![Level 2 Sales Processing](images/dfd_level2_sales.png)

```mermaid
flowchart LR
    AT["Admin / Treasurer"]

    P61("6.1 Validate Sale and Entities")
    P62("6.2 Record Sale and Mark Lot Sold")
    P63("6.3 Generate Payment Schedules")
    P64("6.4 Auto-Create Document Checklist")
    P65("6.5 Archive, Restore and Query Sales")

    D1[("D1 | agents")]
    D2[("D2 | staff")]
    D3[("D3 | clients")]
    D4[("D4 | properties")]
    D6[("D6 | reservations")]
    D7[("D7 | sales")]
    D8[("D8 | payment_schedules")]
    D9[("D9 | payments")]
    D13[("D13 | documents")]
    D15[("D15 | audit.change_log")]

    AT -->|Create Sale Request| P61
    D2 -->|Active Staff Check| P61
    D3 -->|Active Client and Assigned Agent| P61
    D1 -->|Active Agent Check| P61
    D4 -->|Locked Property Status| P61
    D6 -->|Active Reservation Check| P61
    P61 -->|Validated Sale Payload| P62

    P62 -->|New Sale Record| D7
    P62 -->|Sold Lot Status| D4
    P62 -->|Converted Reservation Status| D6
    P62 -->|Sale Audit Entry| D15
    P62 -->|Installment Term Data| P63
    P62 -->|New Sale ID Trigger Event| P64
    P62 -->|Sale Created Confirmation| AT

    P63 -->|Monthly Schedule Rows| D8
    P64 -->|Four Default Document Rows| D13

    AT -->|List, Archive, Restore, Balance and Schedule Queries| P65
    D7 -->|Sale Records| P65
    D8 -->|Schedule Rows| P65
    D9 -->|Payment Totals| P65
    D4 -->|Property Details| P65
    D3 -->|Client Details| P65
    D1 -->|Agent Details| P65
    D2 -->|Staff Details| P65
    P65 -->|Archived or Restored Flag| D7
    P65 -->|Restored Sold Status| D4
    P65 -->|Sales, Balance and Schedule Responses| AT
```

| Process | Inputs | Outputs | Data Stores Read / Written | Roles Allowed |
| :--- | :--- | :--- | :--- | :--- |
| **6.1 Validate Sale & Entities** | Create Sale Request (`property_id`, `client_id`, `staff_id`, optional `agent_id`, `sale_price`, `commission_amount`, `payment_type`, `term_months`) | Validated Sale Payload | D2, D3, D1, D4 (`FOR UPDATE`), D6 (`fn_sale_check_reservation` trigger) (read) | Admin, Treasurer |
| **6.2 Record Sale & Mark Lot Sold** | Validated Sale Payload | Sale Created Confirmation; Installment Term Data; New Sale ID Trigger Event | D7 (write), D4 (write `status='sold'`), D6 (`fn_sale_convert_reservation` write), D15 (write via trigger) | Admin, Treasurer |
| **6.3 Generate Payment Schedules** | Installment Term Data (`payment_type = 'installment'`, `term_months > 0`) | Monthly Schedule Rows | D8 (write) | Admin, Treasurer (inside `sp_create_sale`) |
| **6.4 Auto-Create Document Checklist** | New Sale ID Trigger Event (`trg_auto_create_docs`) | Four Default Document Rows (`Deed of Sale`, `BIR eCAR`, `Land Title Transfer`, `Tax Declaration`) | D13 (write) | System Trigger (`fn_create_document_checklist`) |
| **6.5 Archive, Restore & Query Sales** | `GET /sales`, `GET /sales/archived`, `PUT archive/restore`, `GET /:sale_id/balance`, `GET /:sale_id/schedules` | Sales, Balance & Schedule Responses | D1, D2, D3, D9 (read), D4, D7 (read/write), D8 (read) | Admin, Treasurer |

---

## 7. Level 2 — Process 7.0: Payments & Ledger Posting

![Level 2 Payments and Ledger Posting](images/dfd_level2_payments.png)

```mermaid
flowchart LR
    AT["Admin / Treasurer"]

    P71("7.1 Validate and Record Payment")
    P72("7.2 Reverse Mistaken Payment")
    P73("7.3 Refresh Schedule Status")
    P74("7.4 Post Immutable Ledger Entry")
    P75("7.5 View Payment History")

    D7[("D7 | sales")]
    D8[("D8 | payment_schedules")]
    D9[("D9 | payments")]
    D10[("D10 | ledger_entries")]
    D11[("D11 | cash_accounts")]
    D15[("D15 | audit.change_log")]

    AT -->|Record Payment Request| P71
    D7 -->|Active Sale and Price| P71
    D9 -->|Existing Paid Total| P71
    D8 -->|Target Schedule Check| P71
    D11 -->|Cash Account Check| P71
    P71 -->|Positive Payment Row| D9
    P71 -->|Schedule Refresh Request| P73
    P71 -->|Ledger Credit Data| P74
    P71 -->|Payment Recorded Confirmation| AT

    AT -->|Reverse Payment Request and Reason| P72
    D9 -->|Original Payment and Reversal Check| P72
    P72 -->|Negative Reversal Row| D9
    P72 -->|Schedule Refresh Request| P73
    P72 -->|Ledger Debit Data| P74
    P72 -->|Reversal Audit Entry| D15
    P72 -->|Reversal Confirmation| AT

    P73 -->|Schedule ID| D8
    D9 -->|Schedule Payment Sum| P73
    P73 -->|Updated Paid or Pending Status| D8

    P74 -->|Immutable Ledger Entry| D10

    AT -->|List Payments Request| P75
    D9 -->|All Payment Rows| P75
    P75 -->|Payment History List| AT
```

| Process | Inputs | Outputs | Data Stores Read / Written | Roles Allowed |
| :--- | :--- | :--- | :--- | :--- |
| **7.1 Validate & Record Payment** | Record Payment Request (`sale_id`, optional `schedule_id`, `amount`, `account_id`) | Positive Payment Row; Schedule Refresh Request; Ledger Credit Data; Payment Recorded Confirmation | D7, D8, D11 (read), D9 (read/write) | Admin, Treasurer |
| **7.2 Reverse Mistaken Payment** | Reverse Payment Request (`payment_id`, `reason`) | Negative Reversal Row; Schedule Refresh Request; Ledger Debit Data; Reversal Audit Entry; Reversal Confirmation | D9 (read/write), D15 (write `REVERSE` entry) | Admin, Treasurer |
| **7.3 Refresh Schedule Status** | Schedule Refresh Request (`fn_refresh_schedule_status`) | Updated `paid` or `pending` Status | D9 (read sum), D8 (read/write) | System Procedure (inside `sp_record_payment` / `sp_reverse_payment`) |
| **7.4 Post Immutable Ledger Entry** | Ledger Credit/Debit Data | Immutable Ledger Entry | D10 (append-only write) | System Procedure (inside `sp_record_payment` / `sp_reverse_payment`) |
| **7.5 View Payment History** | List Payments Request (`GET /api/payments`) | Payment History List | D9 (read) | Admin, Treasurer |

---

## 8. Level 2 — Process 5.0: Property Reservations

![Level 2 Property Reservations](images/dfd_level2_reservations.png)

```mermaid
flowchart LR
    AT["Admin / Treasurer"]

    P51("5.1 Create Reservation")
    P52("5.2 Cancel Reservation")
    P53("5.3 Auto-Expire Reservations Job")
    P54("5.4 Convert Reservation on Sale and Query")

    D1[("D1 | agents")]
    D3[("D3 | clients")]
    D4[("D4 | properties")]
    D6[("D6 | reservations")]
    D7[("D7 | sales")]
    D15[("D15 | audit.change_log")]

    AT -->|Reserve Lot Request| P51
    D4 -->|Locked Property Check| P51
    D3 -->|Client and Assigned Agent| P51
    D1 -->|Approved Agent Check| P51
    P51 -->|New Active Reservation| D6
    P51 -->|Reserved Lot Status| D4
    P51 -->|Reservation Audit Entry| D15
    P51 -->|Created Reservation Response| AT

    AT -->|Cancel Reservation Request| P52
    D6 -->|Active Reservation Check| P52
    P52 -->|Cancelled Status and Role| D6
    P52 -->|Available Lot Status| D4
    P52 -->|Cancellation Audit Entry| D15
    P52 -->|Cancellation Confirmation| AT

    D6 -->|Expired Active Reservations| P53
    P53 -->|Expired Reservation Status| D6
    P53 -->|Available Lot Status| D4
    P53 -->|Expiry Audit Entry| D15

    AT -->|Reservation List or Active Query| P54
    D7 -->|New Sale Event| P54
    D6 -->|Reservation Records| P54
    D4 -->|Property Details| P54
    D3 -->|Client Details| P54
    D1 -->|Agent Details| P54
    P54 -->|Converted Reservation Status| D6
    P54 -->|Reservation List or Record| AT
```

| Process | Inputs | Outputs | Data Stores Read / Written | Roles Allowed |
| :--- | :--- | :--- | :--- | :--- |
| **5.1 Create Reservation** | Reserve Lot Request (`POST /api/properties/:id/reserve`: `client_id`, optional `agent_id`, `expires_at`, `notes`) | New Active Reservation; Reserved Lot Status; Reservation Audit Entry; Created Reservation Response | D1, D3 (read), D4, D6 (read/write), D15 (write via trigger) | Admin, Treasurer |
| **5.2 Cancel Reservation** | Cancel Reservation Request (`PUT /api/properties/:id/cancel-reservation`) | Cancelled Status & Role; Available Lot Status; Cancellation Audit Entry; Cancellation Confirmation | D4, D6 (read/write), D15 (write via trigger) | Admin, Treasurer |
| **5.3 Auto-Expire Reservations Job** | Expired Active Reservations (`expires_at <= now()`, polled every 5 min by `server.js` and before `sp_reserve_property`) | Expired Reservation Status; Available Lot Status; Expiry Audit Entry | D4, D6 (read/write), D15 (write via trigger) | System Scheduled Job (`sp_expire_reservations`) |
| **5.4 Convert Reservation on Sale & Query** | `GET /properties/reservations`, `GET /properties/:id/reservation`; New Sale Event (`trg_sales_convert_reservation`) | Converted Reservation Status; Reservation List or Record | D1, D3, D4, D7 (read), D6 (read/write) | Admin, Treasurer (query); System Trigger (convert) |

---

## Assumptions and Unclear Parts

1. **Scheduled Background Jobs as DFD Inputs**: `server.js` runs two `setInterval` background jobs—hourly expired-token cleanup (`DELETE FROM app.blacklisted_tokens WHERE expires_at < NOW()`) and 5-minute reservation expiry (`CALL app.sp_expire_reservations()`). Because DFDs do not model wall-clock timers as external entities, `5.3 Auto-Expire Reservations Job` is modeled as reading expirable rows from `D6 | reservations` and updating `D6` and `D4 | properties`.
2. **Database Triggers vs. Application Processes**: Several writes happen inside PostgreSQL triggers (`trg_auto_create_docs`, `trg_sales_check_reservation`, `trg_sales_convert_reservation`, `trg_*_audit`) rather than Express controller SQL. In Level 2 diagrams, these are represented as dedicated sub-processes or trigger-driven data flows so the full data lifecycle is visible.
3. **`staff` Table in Agent/Reservation Flows**: `app.staff` (`D2`) is only referenced during lot visit tracking in sales (`sp_create_sale`, `getSales`, `getArchivedSales`) and staff CRUD/archive/restore/delete; staff members do not log in or have authentication credentials.
4. **Supabase Storage Deletion**: `sp_delete_archived_property` and `fn_purge_archived` delete rows from `app.property_photos` (`D5`), but no backend code deletes the corresponding image objects from the external `Supabase Storage` bucket.
5. **Reopening a Sold Lot**: `sp_set_property_status` (`PUT /api/properties/:id/status`) only accepts `'available'` (reserving requires `POST /api/properties/:id/reserve`) and restricts reopening a `'sold'` lot to `admin` only after the active sale is archived.
6. **`transfer` Source Type in `ledger_entries`**: `app.ledger_entries` (`D10`) allows `source_type IN ('payment', 'expense', 'transfer')`, but no current Express route or stored procedure inserts a `'transfer'` entry.
