-- Database: GovAudit360
-- Target: SQLite/PostgreSQL compatible enterprise patterns

-- ============================================================
-- TABLE: Users
-- Stores system users with roles for authorization
-- ============================================================
CREATE TABLE IF NOT EXISTS Users (
    UserId INTEGER PRIMARY KEY AUTOINCREMENT,
    Username TEXT NOT NULL UNIQUE,
    Email TEXT NOT NULL UNIQUE,
    Role TEXT NOT NULL DEFAULT 'User',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE: Permits
-- Core business entity for permit management
-- ============================================================
CREATE TABLE IF NOT EXISTS Permits (
    PermitId INTEGER PRIMARY KEY AUTOINCREMENT,
    PermitNumber TEXT NOT NULL UNIQUE,
    Title TEXT NOT NULL,
    Description TEXT,
    Status TEXT NOT NULL DEFAULT 'Pending' CHECK (Status IN ('Pending', 'Approved', 'Rejected')),
    SubmittedById INTEGER NOT NULL,
    SubmittedAt TIMESTAMP NOT NULL,
    ApprovedAt TIMESTAMP,
    ApprovedById INTEGER,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (SubmittedById) REFERENCES Users(UserId),
    FOREIGN KEY (ApprovedById) REFERENCES Users(UserId)
);

-- ============================================================
-- TABLE: AuditLogs
-- Tracks all status changes with full audit trail
-- ============================================================
CREATE TABLE IF NOT EXISTS AuditLogs (
    AuditId INTEGER PRIMARY KEY AUTOINCREMENT,
    PermitId INTEGER NOT NULL,
    OldStatus TEXT NOT NULL,
    NewStatus TEXT NOT NULL,
    ModifiedBy INTEGER NOT NULL,
    ModifiedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    Reason TEXT,
    FOREIGN KEY (PermitId) REFERENCES Permits(PermitId),
    FOREIGN KEY (ModifiedBy) REFERENCES Users(UserId)
);

-- ============================================================
-- INDEXES: Performance optimization for enterprise queries
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_permits_status ON Permits(Status);
CREATE INDEX IF NOT EXISTS idx_permits_submitted_at ON Permits(SubmittedAt DESC);
CREATE INDEX IF NOT EXISTS idx_auditlogs_permit_id ON AuditLogs(PermitId);
CREATE INDEX IF NOT EXISTS idx_auditlogs_modified_at ON AuditLogs(ModifiedAt DESC);
CREATE INDEX IF NOT EXISTS idx_users_role ON Users(Role);
CREATE INDEX IF NOT EXISTS idx_permits_dashboard ON Permits(Status, SubmittedAt DESC);

-- ============================================================
-- VIEW: vw_PermitSummary
-- Calculates status counts efficiently using indexed columns
-- Returns: TotalPermits, PendingCount, ApprovedCount, RejectedCount
-- ============================================================
CREATE VIEW IF NOT EXISTS vw_PermitSummary AS
SELECT 
    COUNT(*) as TotalPermits,
    SUM(CASE WHEN Status = 'Pending' THEN 1 ELSE 0 END) as PendingCount,
    SUM(CASE WHEN Status = 'Approved' THEN 1 ELSE 0 END) as ApprovedCount,
    SUM(CASE WHEN Status = 'Rejected' THEN 1 ELSE 0 END) as RejectedCount
FROM Permits;

-- ============================================================
-- FUNCTION: fn_GetPermitDetails
-- Returns detailed permit information with user data
-- ============================================================
CREATE VIEW IF NOT EXISTS vw_PermitDetails AS
SELECT 
    p.PermitId,
    p.PermitNumber,
    p.Title,
    p.Description,
    p.Status,
    p.SubmittedById,
    p.SubmittedAt,
    p.ApprovedAt,
    p.ApprovedById,
    u.Username as SubmitterUsername
FROM Permits p
LEFT JOIN Users u ON p.SubmittedById = u.UserId;

-- ============================================================
-- TRIGGER: trg_AuditStatusChange
-- Automatic audit logging on status updates
-- ============================================================
CREATE TRIGGER IF NOT EXISTS trg_AuditStatusChange
AFTER UPDATE ON Permits
WHEN OLD.Status != NEW.Status
BEGIN
    INSERT INTO AuditLogs (PermitId, OldStatus, NewStatus, ModifiedBy, ModifiedAt)
    VALUES (NEW.PermitId, OLD.Status, NEW.Status, 1, CURRENT_TIMESTAMP);
END;

-- ============================================================
-- TRIGGER: trg_AutoSetTimestamps
-- Automatically update UpdatedAt on row modification
-- ============================================================
CREATE TRIGGER IF NOT EXISTS trg_AutoSetTimestamps
AFTER UPDATE ON Permits
BEGIN
    UPDATE Permits SET UpdatedAt = CURRENT_TIMESTAMP WHERE PermitId = NEW.PermitId;
END;

-- ============================================================
-- INDEX: Combined index for efficient dashboard queries
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_permits_dashboard 
ON Permits(Status, SubmittedAt DESC);