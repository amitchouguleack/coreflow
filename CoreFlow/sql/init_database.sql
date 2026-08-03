-- Initialize GovAudit360 Database
-- SQLite-Compatible Version

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS Users (
    UserId INTEGER PRIMARY KEY AUTOINCREMENT,
    Username TEXT NOT NULL UNIQUE,
    Email TEXT NOT NULL UNIQUE,
    Role TEXT NOT NULL DEFAULT 'User',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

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

CREATE INDEX IF NOT EXISTS idx_permits_status ON Permits(Status);
CREATE INDEX IF NOT EXISTS idx_permits_submitted_at ON Permits(SubmittedAt DESC);
CREATE INDEX IF NOT EXISTS idx_auditlogs_permit_id ON AuditLogs(PermitId);
CREATE INDEX IF NOT EXISTS idx_auditlogs_modified_at ON AuditLogs(ModifiedAt DESC);
CREATE INDEX IF NOT EXISTS idx_users_role ON Users(Role);
CREATE INDEX IF NOT EXISTS idx_permits_dashboard ON Permits(Status, SubmittedAt DESC);

CREATE VIEW IF NOT EXISTS vw_PermitSummary AS
SELECT 
    COUNT(*) as TotalPermits,
    SUM(CASE WHEN Status = 'Pending' THEN 1 ELSE 0 END) as PendingCount,
    SUM(CASE WHEN Status = 'Approved' THEN 1 ELSE 0 END) as ApprovedCount,
    SUM(CASE WHEN Status = 'Rejected' THEN 1 ELSE 0 END) as RejectedCount
FROM Permits;

CREATE TRIGGER IF NOT EXISTS trg_AuditStatusChange
AFTER UPDATE ON Permits
WHEN OLD.Status != NEW.Status
BEGIN
    INSERT INTO AuditLogs (PermitId, OldStatus, NewStatus, ModifiedBy, ModifiedAt)
    VALUES (NEW.PermitId, OLD.Status, NEW.Status, 1, CURRENT_TIMESTAMP);
END;

INSERT INTO Users (Username, Email, Role) VALUES ('admin', 'admin@enterprise.gov', 'Administrator');
INSERT INTO Users (Username, Email, Role) VALUES ('auditor', 'auditor@enterprise.gov', 'Auditor');
INSERT INTO Users (Username, Email, Role) VALUES ('analyst', 'analyst@enterprise.gov', 'Analyst');
INSERT INTO Users (Username, Email, Role) VALUES ('submitter1', 'submitter1@enterprise.gov', 'User');
INSERT INTO Users (Username, Email, Role) VALUES ('submitter2', 'submitter2@enterprise.gov', 'User');

INSERT INTO Permits (PermitNumber, Title, Description, Status, SubmittedById, SubmittedAt, CreatedAt) VALUES
('PERMIT-20260801-1001', 'Environmental Impact Assessment', 'River site assessment', 'Pending', 4, datetime('now', '-3 days'), datetime('now', '-3 days'));

INSERT INTO Permits (PermitNumber, Title, Description, Status, SubmittedById, SubmittedAt, CreatedAt) VALUES
('PERMIT-20260801-1002', 'Construction Permit', 'Downtown building', 'Pending', 5, datetime('now', '-2 days'), datetime('now', '-2 days'));

INSERT INTO Permits (PermitNumber, Title, Description, Status, SubmittedById, SubmittedAt, ApprovedAt, ApprovedById, CreatedAt) VALUES
('PERMIT-20260801-0901', 'Water Usage Permit', 'Agricultural irrigation', 'Approved', 4, datetime('now', '-10 days'), datetime('now', '-5 days'), 1, datetime('now', '-10 days'));

INSERT INTO Permits (PermitNumber, Title, Description, Status, SubmittedById, SubmittedAt, ApprovedAt, ApprovedById, CreatedAt) VALUES
('PERMIT-20260801-0902', 'Air Quality Permit', 'Manufacturing facility', 'Approved', 5, datetime('now', '-8 days'), datetime('now', '-3 days'), 1, datetime('now', '-8 days'));

INSERT INTO Permits (PermitNumber, Title, Description, Status, SubmittedById, SubmittedAt, CreatedAt) VALUES
('PERMIT-20260801-0801', 'Noise Permit', 'Construction exemption', 'Rejected', 4, datetime('now', '-7 days'), datetime('now', '-7 days'));

INSERT INTO AuditLogs (PermitId, OldStatus, NewStatus, ModifiedBy, ModifiedAt, Reason) VALUES
(4, 'Pending', 'Approved', 1, datetime('now', '-5 days'), 'Document review completed');

INSERT INTO AuditLogs (PermitId, OldStatus, NewStatus, ModifiedBy, ModifiedAt, Reason) VALUES
(5, 'Pending', 'Approved', 1, datetime('now', '-3 days'), 'Requirements met');

INSERT INTO AuditLogs (PermitId, OldStatus, NewStatus, ModifiedBy, ModifiedAt, Reason) VALUES
(6, 'Pending', 'Rejected', 1, datetime('now', '-7 days'), 'Insufficient documentation');