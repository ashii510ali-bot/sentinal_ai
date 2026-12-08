
-- ==========================================
-- SENTINELAI DATABASE SCHEMA
-- ==========================================

-- ==========================================
-- 1. ORGANIZATIONS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_name VARCHAR(150) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 2. USERS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    full_name VARCHAR(100) NOT NULL,

    email VARCHAR(255) UNIQUE NOT NULL,

    password_hash TEXT NOT NULL,

    account_type VARCHAR(30) NOT NULL DEFAULT 'individual'
        CHECK (account_type IN ('individual', 'organization')),

    organization_id UUID REFERENCES organizations(id)
        ON DELETE SET NULL,

    role VARCHAR(30) NOT NULL DEFAULT 'user',

    is_active BOOLEAN DEFAULT TRUE,

    last_login_at TIMESTAMP,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 3. SECURITY SCAN HISTORY TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS scan_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL REFERENCES users(id)
        ON DELETE CASCADE,

    scan_type VARCHAR(20) NOT NULL
        CHECK (scan_type IN ('url', 'email', 'message')),

    scan_input TEXT NOT NULL,

    risk_level VARCHAR(20) DEFAULT 'pending'
        CHECK (risk_level IN (
            'pending',
            'safe',
            'low',
            'medium',
            'high',
            'critical',
            'unknown'
        )),

    risk_score INTEGER DEFAULT 0
        CHECK (risk_score BETWEEN 0 AND 100),

    scan_status VARCHAR(20) DEFAULT 'pending'
        CHECK (scan_status IN ('pending', 'completed', 'failed')),

    findings JSONB DEFAULT '[]'::jsonb,

    sender_email VARCHAR(255),

    sender_domain VARCHAR(255),

    email_headers TEXT,

    authentication_results JSONB DEFAULT '{}'::jsonb,

    url_analysis JSONB DEFAULT '[]'::jsonb,

    scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- SCAN HISTORY INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_scan_history_user
ON scan_history(user_id);

CREATE INDEX IF NOT EXISTS idx_scan_history_date
ON scan_history(scanned_at DESC);

CREATE INDEX IF NOT EXISTS idx_scan_history_user_date
ON scan_history(user_id, scanned_at DESC);


-- ==========================================
-- 4. SECURITY ALERTS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS security_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL REFERENCES users(id)
        ON DELETE CASCADE,

    related_scan_id UUID REFERENCES scan_history(id)
        ON DELETE SET NULL,

    alert_type VARCHAR(40) NOT NULL
        CHECK (alert_type IN (
            'phishing',
            'suspicious_url',
            'suspicious_email',
            'suspicious_message',
            'security_scan'
        )),

    title VARCHAR(200) NOT NULL,

    description TEXT NOT NULL,

    severity VARCHAR(20) NOT NULL
        CHECK (severity IN (
            'critical',
            'high',
            'medium',
            'low'
        )),

    is_read BOOLEAN DEFAULT FALSE,

    status VARCHAR(20) DEFAULT 'active'
        CHECK (status IN ('active', 'resolved')),

    read_at TIMESTAMP,

    resolved_at TIMESTAMP,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- SECURITY ALERT INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_security_alerts_user
ON security_alerts(user_id);

CREATE INDEX IF NOT EXISTS idx_security_alerts_created
ON security_alerts(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_alerts_severity
ON security_alerts(severity);

CREATE INDEX IF NOT EXISTS idx_security_alerts_user_status
ON security_alerts(user_id, status, is_read);


-- ==========================================
-- 5. SECURITY ASSISTANT TABLES
-- ==========================================

CREATE TABLE IF NOT EXISTS assistant_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    title VARCHAR(200) DEFAULT 'New Conversation',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS assistant_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    conversation_id UUID NOT NULL
        REFERENCES assistant_conversations(id) ON DELETE CASCADE,

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('user', 'assistant')),

    content TEXT NOT NULL,

    model VARCHAR(100),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- ASSISTANT INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_assistant_conversations_user
ON assistant_conversations(user_id);

CREATE INDEX IF NOT EXISTS idx_assistant_conversations_updated
ON assistant_conversations(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_assistant_messages_conversation
ON assistant_messages(conversation_id);

CREATE INDEX IF NOT EXISTS idx_assistant_messages_created
ON assistant_messages(created_at);


-- ==========================================
-- 6. AI AGENT RUNS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS ai_agent_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    organization_id UUID
        REFERENCES organizations(id) ON DELETE SET NULL,

    agent_key VARCHAR(50) NOT NULL
        CHECK (agent_key IN (
            'threat_detection',
            'phishing_detection',
            'incident_response',
            'log_analysis',
            'vulnerability_assessment',
            'soc_assistant'
        )),

    task_type VARCHAR(100) NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'running',
            'completed',
            'failed'
        )),

    task_input JSONB DEFAULT '{}'::jsonb,

    task_result JSONB DEFAULT '{}'::jsonb,

    risk_level VARCHAR(20)
        CHECK (
            risk_level IS NULL OR
            risk_level IN (
                'safe',
                'low',
                'medium',
                'high',
                'critical'
            )
        ),

    model VARCHAR(100),

    execution_time_ms INTEGER DEFAULT 0
        CHECK (execution_time_ms >= 0),

    related_scan_id UUID
        REFERENCES scan_history(id) ON DELETE SET NULL,

    related_alert_id UUID
        REFERENCES security_alerts(id) ON DELETE SET NULL,

    error_message TEXT,

    started_at TIMESTAMP,

    completed_at TIMESTAMP,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- AI AGENT QUEUE INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_agent_runs_user
ON ai_agent_runs(user_id);

CREATE INDEX IF NOT EXISTS idx_agent_runs_organization
ON ai_agent_runs(organization_id);

CREATE INDEX IF NOT EXISTS idx_agent_runs_agent
ON ai_agent_runs(agent_key);

CREATE INDEX IF NOT EXISTS idx_agent_runs_status
ON ai_agent_runs(status);

CREATE INDEX IF NOT EXISTS idx_agent_runs_created
ON ai_agent_runs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_agent_runs_scan
ON ai_agent_runs(related_scan_id);

CREATE INDEX IF NOT EXISTS idx_agent_runs_alert
ON ai_agent_runs(related_alert_id);

-- Background queue: fetch pending tasks in creation order
CREATE INDEX IF NOT EXISTS idx_agent_runs_status_created
ON ai_agent_runs(status, created_at);

-- User-specific agent history
CREATE INDEX IF NOT EXISTS idx_agent_runs_user_created
ON ai_agent_runs(user_id, created_at DESC);


-- ==========================================
-- END OF SENTINELAI SCHEMA
-- ==========================================
SELECT
    id,
    agent_key,
    status,
    task_result,
    risk_level,
    created_at
FROM ai_agent_runs
WHERE agent_key = 'threat_detection'
ORDER BY created_at DESC
LIMIT 5;

-- =========================================================
-- SOC INCIDENT RESPONSE MODULE
-- Organization-scoped incident management
-- =========================================================

CREATE TABLE IF NOT EXISTS soc_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    alert_id UUID NOT NULL UNIQUE
        REFERENCES security_alerts(id) ON DELETE CASCADE,

    related_scan_id UUID
        REFERENCES scan_history(id) ON DELETE SET NULL,

    source_user_id UUID
        REFERENCES users(id) ON DELETE SET NULL,

    assigned_to UUID
        REFERENCES users(id) ON DELETE SET NULL,

    created_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    title VARCHAR(255) NOT NULL,
    description TEXT,

    incident_type VARCHAR(60) NOT NULL DEFAULT 'security_alert',

    severity VARCHAR(20) NOT NULL DEFAULT 'medium'
        CHECK (severity IN ('critical', 'high', 'medium', 'low')),

    priority VARCHAR(10) NOT NULL DEFAULT 'P3'
        CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),

    status VARCHAR(30) NOT NULL DEFAULT 'new'
        CHECK (
            status IN (
                'new',
                'triaging',
                'investigating',
                'containment',
                'eradication',
                'recovery',
                'resolved',
                'closed'
            )
        ),

    resolution_summary TEXT,

    detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    first_response_at TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Fast organization and status filtering
CREATE INDEX IF NOT EXISTS idx_soc_incidents_org_status
ON soc_incidents (organization_id, status);

CREATE INDEX IF NOT EXISTS idx_soc_incidents_org_severity
ON soc_incidents (organization_id, severity);

CREATE INDEX IF NOT EXISTS idx_soc_incidents_assigned_to
ON soc_incidents (assigned_to);

CREATE INDEX IF NOT EXISTS idx_soc_incidents_created_at
ON soc_incidents (created_at DESC);


-- =========================================================
-- INCIDENT ACTIVITY / AUDIT HISTORY
-- =========================================================

CREATE TABLE IF NOT EXISTS soc_incident_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    incident_id UUID NOT NULL
        REFERENCES soc_incidents(id) ON DELETE CASCADE,

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    actor_id UUID
        REFERENCES users(id) ON DELETE SET NULL,

    event_type VARCHAR(50) NOT NULL,

    description TEXT NOT NULL,

    metadata JSONB DEFAULT '{}'::jsonb,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_soc_incident_events_incident
ON soc_incident_events (incident_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_soc_incident_events_org
ON soc_incident_events (organization_id, created_at DESC);


-- =========================================================
-- UPDATED_AT TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION update_soc_incident_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_soc_incident_updated_at
ON soc_incidents;

CREATE TRIGGER trg_soc_incident_updated_at
BEFORE UPDATE ON soc_incidents
FOR EACH ROW
EXECUTE FUNCTION update_soc_incident_timestamp();

-- ==========================================
-- THREAT INTELLIGENCE
-- ==========================================

CREATE TABLE IF NOT EXISTS threat_indicators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    indicator_value TEXT NOT NULL,

    indicator_type VARCHAR(30) NOT NULL
        CHECK (indicator_type IN ('ip_address', 'domain', 'url', 'file_hash')),

    category VARCHAR(100) DEFAULT 'Unknown',

    severity VARCHAR(20) DEFAULT 'unknown'
        CHECK (severity IN ('critical', 'high', 'medium', 'low', 'unknown')),

    confidence INTEGER DEFAULT 0
        CHECK (confidence >= 0 AND confidence <= 100),

    source_type VARCHAR(30) DEFAULT 'manual'
        CHECK (source_type IN ('manual', 'user_scan', 'external_feed')),

    source_name VARCHAR(150),

    description TEXT,

    status VARCHAR(30) DEFAULT 'active'
        CHECK (status IN ('active', 'under_review', 'reviewed', 'false_positive')),

    related_scan_id UUID
        REFERENCES scan_history(id) ON DELETE SET NULL,

    latest_agent_run_id UUID
        REFERENCES ai_agent_runs(id) ON DELETE SET NULL,

    created_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    reviewed_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    reviewed_at TIMESTAMP WITH TIME ZONE,

    first_seen TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    last_seen TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (organization_id, indicator_type, indicator_value)
);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_org
ON threat_indicators (organization_id);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_type
ON threat_indicators (organization_id, indicator_type);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_severity
ON threat_indicators (organization_id, severity);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_status
ON threat_indicators (organization_id, status);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_created
ON threat_indicators (created_at DESC);


-- ==========================================
-- THREAT INDICATOR TIMESTAMP
-- ==========================================

CREATE OR REPLACE FUNCTION update_threat_indicator_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_threat_indicator_updated_at
ON threat_indicators;

CREATE TRIGGER trg_threat_indicator_updated_at
BEFORE UPDATE ON threat_indicators
FOR EACH ROW
EXECUTE FUNCTION update_threat_indicator_timestamp();
-- ==========================================
-- THREAT INTELLIGENCE INDICATORS
-- ==========================================

CREATE TABLE IF NOT EXISTS threat_indicators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    indicator_type VARCHAR(20) NOT NULL
        CHECK (
            indicator_type IN (
                'ip',
                'domain',
                'url',
                'file_hash'
            )
        ),

    indicator_value TEXT NOT NULL,

    category VARCHAR(100) DEFAULT 'Unclassified',

    severity VARCHAR(20) DEFAULT 'low'
        CHECK (
            severity IN (
                'critical',
                'high',
                'medium',
                'low',
                'unknown'
            )
        ),

    confidence INTEGER DEFAULT 0
        CHECK (confidence >= 0 AND confidence <= 100),

    source VARCHAR(150) DEFAULT 'User Security Scan',

    description TEXT,

    status VARCHAR(30) DEFAULT 'active'
        CHECK (
            status IN (
                'active',
                'under_review',
                'reviewed'
            )
        ),

    first_seen TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    last_seen TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    related_scan_id UUID
        REFERENCES scan_history(id) ON DELETE SET NULL,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (organization_id, indicator_type, indicator_value)
);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_org
ON threat_indicators(organization_id);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_severity
ON threat_indicators(organization_id, severity);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_status
ON threat_indicators(organization_id, status);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_type
ON threat_indicators(organization_id, indicator_type);

CREATE INDEX IF NOT EXISTS idx_threat_indicators_last_seen
ON threat_indicators(last_seen DESC);


-- ==========================================
-- THREAT INTELLIGENCE ANALYSIS HISTORY
-- ==========================================

CREATE TABLE IF NOT EXISTS threat_intelligence_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    indicator_id UUID NOT NULL
        REFERENCES threat_indicators(id) ON DELETE CASCADE,

    agent_run_id UUID
        REFERENCES ai_agent_runs(id) ON DELETE SET NULL,

    analyzed_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    analysis_summary TEXT,

    risk_level VARCHAR(20),

    findings JSONB DEFAULT '[]'::jsonb,

    recommendations JSONB DEFAULT '[]'::jsonb,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_threat_intel_history_indicator
ON threat_intelligence_history(indicator_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_threat_intel_history_org
ON threat_intelligence_history(organization_id, created_at DESC);
-- =========================================
-- REPORTS TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS security_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    generated_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    report_name VARCHAR(200) NOT NULL,

    report_category VARCHAR(50) NOT NULL
        CHECK (
            report_category IN (
                'Security',
                'Threat',
                'Phishing',
                'Incident',
                'Network'
            )
        ),

    report_format VARCHAR(10) NOT NULL
        CHECK (report_format IN ('PDF', 'CSV', 'XLSX')),

    report_status VARCHAR(20) NOT NULL DEFAULT 'Processing'
        CHECK (
            report_status IN (
                'Processing',
                'Completed',
                'Failed'
            )
        ),

    report_data JSONB,

    error_message TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    completed_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_security_reports_org
ON security_reports(organization_id);

CREATE INDEX IF NOT EXISTS idx_security_reports_created
ON security_reports(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_reports_status
ON security_reports(report_status);

-- Remove old status constraint
ALTER TABLE security_reports
DROP CONSTRAINT IF EXISTS security_reports_report_status_check;

-- Add AI processing status
ALTER TABLE security_reports
ADD CONSTRAINT security_reports_report_status_check
CHECK (
    report_status IN (
        'Processing',
        'AI Processing',
        'Completed',
        'Failed'
    )
);

-- Save the AI agent run linked to each report
ALTER TABLE security_reports
ADD COLUMN IF NOT EXISTS ai_agent_run_id UUID
REFERENCES ai_agent_runs(id) ON DELETE SET NULL;

-- Track when AI analysis finishes
ALTER TABLE security_reports
ADD COLUMN IF NOT EXISTS ai_completed_at TIMESTAMP;

-- Track report download file name
ALTER TABLE security_reports
ADD COLUMN IF NOT EXISTS file_name VARCHAR(255);

-- ==========================================
-- SENTINELAI SOC SETTINGS
-- ==========================================

CREATE TABLE IF NOT EXISTS soc_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    setting_category VARCHAR(50) NOT NULL
        CHECK (
            setting_category IN (
                'security_policies',
                'ai_agents',
                'notifications',
                'access_permissions',
                'system_configuration'
            )
        ),

    setting_key VARCHAR(100) NOT NULL,

    setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,

    updated_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (organization_id, setting_key)
);

-- ==========================================
-- SETTINGS INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_soc_settings_org
ON soc_settings(organization_id);

CREATE INDEX IF NOT EXISTS idx_soc_settings_category
ON soc_settings(organization_id, setting_category);


-- ==========================================
-- SOC SETTINGS AUDIT HISTORY
-- ==========================================

CREATE TABLE IF NOT EXISTS soc_settings_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    setting_id UUID
        REFERENCES soc_settings(id) ON DELETE SET NULL,

    changed_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    action VARCHAR(30) NOT NULL
        CHECK (action IN ('created', 'updated', 'deleted')),

    old_value JSONB,

    new_value JSONB,

    description TEXT,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- AUDIT INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_soc_settings_audit_org
ON soc_settings_audit(organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_soc_settings_audit_user
ON soc_settings_audit(changed_by);

CREATE INDEX IF NOT EXISTS idx_soc_settings_audit_setting
ON soc_settings_audit(setting_id);

-- ==========================================
-- SENTINELAI ADMIN / SOC TEAM MIGRATION
-- ==========================================

-- Allow existing users table to track first-login
-- temporary password change requirement.

ALTER TABLE users
ADD COLUMN IF NOT EXISTS must_change_password
BOOLEAN NOT NULL DEFAULT FALSE;

-- Admin activity audit log

CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    admin_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    organization_id UUID
        REFERENCES organizations(id) ON DELETE SET NULL,

    action VARCHAR(100) NOT NULL,

    target_user_id UUID
        REFERENCES users(id) ON DELETE SET NULL,

    details JSONB DEFAULT '{}'::jsonb,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin
ON admin_audit_logs(admin_id);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_org
ON admin_audit_logs(organization_id);

CREATE INDEX IF NOT EXISTS idx_users_org_role
ON users(organization_id, role);
SELECT
    id,
    status,
    task_result->'summary' AS summary,
    task_result->'confirmedIndicators' AS confirmed,
    task_result->'suspiciousIndicators' AS suspicious,
    task_result->'unverifiedInformation' AS unverified,
    task_result->'potentialImpact' AS impact,
    task_result->'recommendations' AS recommendations,
    task_result->'originalRiskScoreChanged' AS risk_changed
FROM ai_agent_runs
WHERE id = 'e75bfa39-aee7-4716-a5e6-8e087e4457aa';
SELECT
    id,
    status,
    agent_key,
    task_result,
    error_message,
    completed_at
FROM ai_agent_runs
WHERE id = '1375af72-ea17-42aa-8b16-3ad93b810b97';
SELECT
    table_schema,
    table_name,
    column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND column_name IN (
      'risk_score',
      'risk_level',
      'scan_type'
  )
ORDER BY table_name, column_name;
SELECT
    id,
    risk_score,
    risk_level,
    scan_type
FROM scan_history
WHERE id = 'f949f0e0-3240-4159-9476-eb86062012d6';
SELECT
    conname,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'public.ai_agent_runs'::regclass
  AND conname = 'ai_agent_runs_agent_key_check';
  
ALTER TABLE public.ai_agent_runs
DROP CONSTRAINT ai_agent_runs_agent_key_check;

ALTER TABLE public.ai_agent_runs
ADD CONSTRAINT ai_agent_runs_agent_key_check
CHECK (
    agent_key IN (
        'threat_detection',
        'phishing_detection',
        'incident_response',
        'log_analysis',
        'vulnerability_assessment',
        'soc_assistant',
        'soc_phishing_investigation',
        'soc_threat_investigation'
    )
);
SELECT pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conname = 'ai_agent_runs_agent_key_check'
  AND conrelid = 'public.ai_agent_runs'::regclass;
SELECT
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name IN (
    'soc_incidents',
    'soc_incident_events'
)
ORDER BY table_name, ordinal_position;

-- ==========================================
-- SOC USER DASHBOARD SYNCHRONIZATION
-- ==========================================

ALTER TABLE soc_incidents
ADD COLUMN IF NOT EXISTS user_resolution_summary TEXT;

ALTER TABLE soc_incidents
ADD COLUMN IF NOT EXISTS reopened_at TIMESTAMP WITH TIME ZONE;

-- Index for alert-to-incident lookup
CREATE INDEX IF NOT EXISTS idx_soc_incidents_alert
ON soc_incidents(alert_id);

-- Verify new columns
SELECT
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'soc_incidents'
AND column_name IN (
    'user_resolution_summary',
    'reopened_at'
)
ORDER BY column_name;
SELECT
    status,
    severity,
    COUNT(*) AS total
FROM soc_incidents
GROUP BY status, severity
ORDER BY status, severity;
SELECT
    organization_id,
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE status = 'new') AS new,
    COUNT(*) FILTER (WHERE status = 'investigating') AS investigating,
    COUNT(*) FILTER (WHERE status = 'resolved') AS resolved,
    COUNT(*) FILTER (WHERE severity = 'critical') AS critical,
    COUNT(*) FILTER (WHERE severity = 'high') AS high
FROM soc_incidents
GROUP BY organization_id;
SELECT
    table_name,
    column_name,
    data_type,
    column_default
FROM information_schema.columns
WHERE table_name IN (
    'threat_indicators',
    'threat_intelligence_history',
    'ai_agent_runs'
)
ORDER BY table_name, ordinal_position;
ALTER TABLE threat_intelligence_history
ADD COLUMN IF NOT EXISTS risk_score INTEGER,
ADD COLUMN IF NOT EXISTS confidence INTEGER,
ADD COLUMN IF NOT EXISTS review_required BOOLEAN;
SELECT
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
WHERE tc.table_name IN (
    'threat_indicators',
    'threat_intelligence_history'
)
AND tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_type;
SELECT
    conrelid::regclass AS table_name,
    conname AS constraint_name,
    pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid IN (
    'public.threat_indicators'::regclass,
    'public.threat_intelligence_history'::regclass
)
AND contype = 'c'
ORDER BY table_name, constraint_name;

ALTER TABLE public.threat_intelligence_history
ADD COLUMN IF NOT EXISTS risk_score INTEGER,
ADD COLUMN IF NOT EXISTS confidence INTEGER,
ADD COLUMN IF NOT EXISTS review_required BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.threat_intelligence_history
ADD CONSTRAINT threat_intelligence_history_risk_score_check
CHECK (risk_score IS NULL OR (risk_score >= 0 AND risk_score <= 100));

ALTER TABLE public.threat_intelligence_history
ADD CONSTRAINT threat_intelligence_history_confidence_check
CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 100));
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'threat_intelligence_history'
ORDER BY ordinal_position;
SELECT
    conname AS constraint_name,
    pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid = 'public.threat_intelligence_history'::regclass
AND contype = 'c'
ORDER BY conname;
SELECT
    conname AS constraint_name,
    pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid = 'public.threat_intelligence_history'::regclass
AND contype = 'c'
ORDER BY conname;
SELECT
    indicator_type,
    source_type,
    source_name,
    status,
    COUNT(*) AS total
FROM public.threat_indicators
GROUP BY
    indicator_type,
    source_type,
    source_name,
    status
ORDER BY indicator_type;
SELECT *
FROM public.threat_indicators
ORDER BY created_at DESC
LIMIT 10;
SELECT *
FROM public.threat_intelligence_history
ORDER BY created_at DESC
LIMIT 10;
SELECT COUNT(*) AS total_indicators
FROM public.threat_indicators;

SELECT
    column_name,
    data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'scan_history'
ORDER BY ordinal_position;
SELECT
    id,
    scan_type,
    scan_status,
    risk_level,
    risk_score,
    scan_input,
    scanned_at
FROM public.scan_history
ORDER BY scanned_at DESC
LIMIT 10;
SELECT
    scan_type,
    scan_status,
    COUNT(*) AS total_scans
FROM public.scan_history
GROUP BY scan_type, scan_status
ORDER BY scan_type, scan_status;
SELECT
    id,
    scan_input,
    risk_level,
    risk_score,
    findings,
    url_analysis,
    scanned_at
FROM public.scan_history
WHERE scan_type = 'url'
  AND scan_status = 'completed'
ORDER BY scanned_at DESC
LIMIT 15;
SELECT
    sh.scan_type,
    COUNT(*) AS total_scans,
    COUNT(u.id) AS matched_users,
    COUNT(u.organization_id) AS scans_with_organization
FROM public.scan_history sh
LEFT JOIN public.users u
    ON u.id = sh.user_id
WHERE sh.scan_type = 'url'
  AND sh.scan_status = 'completed'
GROUP BY sh.scan_type;
SELECT
    scan_type,
    COUNT(*) AS total_scans,
    COUNT(*) FILTER (
        WHERE scan_input IS NOT NULL
          AND TRIM(scan_input) <> ''
    ) AS scans_with_input
FROM public.scan_history
WHERE scan_status = 'completed'
GROUP BY scan_type;
SELECT
    id,
    agent_key,
    task_type,
    status,
    task_result,
    error_message,
    started_at,
    completed_at,
    execution_time_ms
FROM public.ai_agent_runs
WHERE id = '6a7107ce-ba9b-4497-a5a4-cd27dca02be1';
SELECT
    ar.id AS agent_run_id,
    ar.task_input->>'indicatorId' AS indicator_id,
    ar.status AS agent_status,
    h.id AS history_id,
    h.risk_level AS history_risk_level,
    h.risk_score,
    h.confidence,
    h.review_required,
    ti.latest_agent_run_id,
    ti.status AS indicator_status
FROM public.ai_agent_runs ar
LEFT JOIN public.threat_intelligence_history h
    ON h.agent_run_id = ar.id
LEFT JOIN public.threat_indicators ti
    ON ti.id = h.indicator_id
WHERE ar.id = '6a7107ce-b9ab-4497-a5a4-cd27dca02be1';
SELECT
    id,
    task_type,
    status,
    task_input,
    task_result
FROM public.ai_agent_runs
WHERE id = '6a7107ce-b9ab-4497-a5a4-cd27dca02be1';
SELECT
    id,
    task_type,
    status,
    task_input IS NULL AS input_is_null,
    task_input::text AS input_data,
    task_result IS NULL AS result_is_null
FROM public.ai_agent_runs
WHERE id = '6a7107ce-b9ab-4497-a5a4-cd27dca02be1';
SELECT
    id,
    task_type,
    status,
    task_input IS NULL AS input_is_null,
    task_input::text AS input_data,
    task_result IS NULL AS result_is_null
FROM public.ai_agent_runs
WHERE id = '6a7107ce-b9ab-4497-a5a4-cd27dca02be1';
SELECT COUNT(*)
FROM public.ai_agent_runs
WHERE id = '6a7107ce-b9ab-4497-a5a4-cd27dca02be1';
SELECT current_database(), current_schema();
SELECT
    id,
    agent_key,
    task_type,
    status,
    created_at
FROM public.ai_agent_runs
ORDER BY created_at DESC
LIMIT 10;
SELECT
    id,
    task_input::text AS task_input,
    task_result->>'summary' AS ai_summary,
    task_result->>'riskLevel' AS ai_risk,
    task_result->>'riskScore' AS ai_score,
    task_result->>'confidence' AS ai_confidence
FROM public.ai_agent_runs
WHERE id IN (
    '6a7107ce-b9ab-4497-a5a4-cd27dca02be1',
    '98bdf9b1-6062-4e1a-ab8f-7e28313ccb23'
);
SELECT
    ti.id AS indicator_id,
    ti.indicator_value,
    ti.severity,
    ti.latest_agent_run_id,
    h.id AS history_id,
    h.agent_run_id,
    h.risk_level,
    h.risk_score,
    h.confidence,
    h.review_required
FROM public.threat_indicators ti
LEFT JOIN public.threat_intelligence_history h
    ON h.indicator_id = ti.id
WHERE ti.id = '6b0efbeb-d1dd-4e8d-a9e4-cbaf501d897d';
SELECT
    ar.id AS agent_run_id,
    ar.organization_id AS run_org,
    ar.task_input->>'indicatorId' AS input_indicator_id,
    ti.id AS matched_indicator_id,
    ti.organization_id AS indicator_org,
    ar.status,
    ar.agent_key,
    ar.task_type
FROM public.ai_agent_runs ar
LEFT JOIN public.threat_indicators ti
    ON ti.id::text = ar.task_input->>'indicatorId'
WHERE ar.id = '98bdf9b1-6062-4e1a-ab8f-7e28313ccb23';
SELECT
    conname,
    contype,
    pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid =
    'public.threat_intelligence_history'::regclass;
	SELECT
    id,
    indicator_id,
    agent_run_id,
    risk_level,
    risk_score,
    confidence,
    review_required
FROM public.threat_intelligence_history
WHERE agent_run_id IN (
    '6a7107ce-b9ab-4497-a5a4-cd27dca02be1',
    '98bdf9b1-6062-4e1a-ab8f-7e28313ccb23'
);
SELECT
    tih.id,
    tih.indicator_id,
    tih.agent_run_id,
    tih.analysis_summary,
    tih.risk_level,
    tih.risk_score,
    tih.confidence,
    tih.review_required,
    ar.status AS agent_status,
    ar.task_result
FROM public.threat_intelligence_history tih
LEFT JOIN public.ai_agent_runs ar
    ON ar.id = tih.agent_run_id
WHERE tih.indicator_id = '6b0efbeb-d1dd-4e8d-a9e4-cbaf501d897d'
ORDER BY tih.created_at DESC;
UPDATE security_reports
SET report_status = CASE
    WHEN LOWER(report_status) = 'completed'
        THEN 'Completed'
    WHEN LOWER(report_status) = 'failed'
        THEN 'Failed'
    ELSE report_status
END
WHERE LOWER(report_status) IN ('completed', 'failed');
SELECT
    r.id,
    r.report_name,
    r.report_status,
    a.agent_key,
    a.task_type,
    a.status AS ai_status,
    a.error_message
FROM security_reports r
LEFT JOIN ai_agent_runs a
    ON a.id = r.ai_agent_run_id
ORDER BY r.created_at DESC
LIMIT 5;