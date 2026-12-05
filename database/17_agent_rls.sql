BEGIN;

-- Agents can read ONLY their own row
DROP POLICY IF EXISTS agents_read_self ON app.agents;
CREATE POLICY agents_read_self ON app.agents
    FOR SELECT
    USING (
        current_setting('app.current_role', true) = 'agent'
        AND id = NULLIF(current_setting('app.current_agent_id', true), '')::bigint
    );

-- Agents can read ONLY clients assigned to them
DROP POLICY IF EXISTS clients_read_own ON app.clients;
CREATE POLICY clients_read_own ON app.clients
    FOR SELECT
    USING (
        current_setting('app.current_role', true) = 'agent'
        AND assigned_agent_id = NULLIF(current_setting('app.current_agent_id', true), '')::bigint
    );

-- Agents can read ONLY their own sales (needed for the property join)
DROP POLICY IF EXISTS sales_read_own ON app.sales;
CREATE POLICY sales_read_own ON app.sales
    FOR SELECT
    USING (
        current_setting('app.current_role', true) = 'agent'
        AND agent_id = NULLIF(current_setting('app.current_agent_id', true), '')::bigint
    );

COMMIT;