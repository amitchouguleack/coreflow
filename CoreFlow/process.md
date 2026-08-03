# GovAudit360 Development Process

## Project Overview

**GovAudit360** is an enterprise-grade ASP.NET Core MVC reference application designed for government permit management with comprehensive audit trail capabilities.

---

## What This Project Does

### Core Functionality
- **Permit Management System**: Create, view, and track permit applications through their lifecycle
- **Audit Trail System**: Automatic logging of all status changes with full context
- **Dashboard Analytics**: Real-time statistics on permit statuses (Pending, Approved, Rejected)

### Key Features
1. **End-to-End Audit Compliance**: Every status change is captured with `old_status`, `new_status`, `modified_by`, and `timestamp`
2. **Database-Level Auditing**: SQLite triggers automatically log changes without application-level intervention
3. **High Performance Queries**: Views and indexes optimize dashboard reporting
4. **Zero-Cost Execution**: Runs entirely on local SQLite with no cloud dependencies
5. **Enterprise-Ready UI**: Bootstrap 5.3 responsive design with status badges and modal audit history

---

## Development Process & Decisions

### 1. Architecture Decisions

#### Why ASP.NET Core MVC?
- Proven enterprise patterns with separation of concerns
- Razor views for rapid frontend development
- Built-in model binding and validation
- Excellent testability with dependency injection

#### Why Dapper vs Entity Framework?
- **Performance**: Dapper has minimal overhead vs ORM materialization
- **Control**: Direct SQL execution for stored procedures and complex queries
- **Audit Compliance**: Explicit query control ensures audit trail integrity
- **Simplicity**: Micro-ORM with single responsibility

#### Why SQLite for Enterprise?
- **Zero Cost**: No licensing fees or cloud costs
- **File-Based**: Easy deployment and backup
- **SQL Compatibility**: Works with PostgreSQL patterns
- **Triggers**: Full trigger support for automatic auditing

### 2. Database Design

#### Tables Created
```
Users (5 sample users: admin, auditor, analyst, submitter1, submitter2)
Permits (core business entity)
AuditLogs (change tracking)
```

#### Key Design Patterns
- **Foreign Key Constraints**: Data integrity between related tables
- **CHECK Constraints**: Status field enforces valid values (Pending, Approved, Rejected)
- **Automatic Timestamps**: CreatedAt/UpdatedAt defaults to CURRENT_TIMESTAMP
- **Index Strategy**: Composite and single-column indexes for query optimization

### 3. Audit Trail Implementation

#### Dual Protection Mechanism
1. **Application-Level Logging**: `sp_UpdatePermitStatus()` procedure inserts audit record
2. **Database-Level Trigger**: `trg_AuditStatusChange` fires on any status update

```sql
CREATE TRIGGER trg_AuditStatusChange
AFTER UPDATE ON Permits
WHEN OLD.Status != NEW.Status
BEGIN
    INSERT INTO AuditLogs (PermitId, OldStatus, NewStatus, ModifiedBy, ModifiedAt)
    VALUES (NEW.PermitId, OLD.Status, NEW.Status, 1, CURRENT_TIMESTAMP);
END;
```

### 4. Repository Pattern

#### Separation of Concerns
- `IPermitRepository` - Interface definition
- `PermitRepository` - Dapper implementation
- Same pattern for `IAuditRepository`

#### Async-First Design
All data access methods return `Task<T>` for scalability:
```csharp
public async Task<List<Permit>> GetAllAsync();
public async Task<PermitSummary> GetSummaryAsync();
public async Task<bool> UpdateStatusAsync(int permitId, string status, int userId);
```

### 5. Frontend Architecture

#### Bootstrap 5.3 Components Used
- **Navbar**: Persistent navigation with active state highlighting
- **Cards**: Dashboard summary statistics
- **Tables**: Permit listing with hover effects
- **Modals**: Inline audit history per permit
- **Badges**: Status color-coding (success/warning/danger)

#### JavaScript Enhancements
- Fetch API for dynamic audit history loading
- Bootstrap modal integration for audit trails
- Native form validation before submission

---

## Files Structure

```
GovAudit360/
├── Controllers/          # MVC Controllers (Permit, Audit, Home)
├── Models/               # Domain entities (Permit, User, AuditLog)
├── Repositories/         # Dapper data access layer
├── Views/                # Razor views with Bootstrap styling
├── sql/                  # Database schema and initialization scripts
├── wwwroot/              # Static assets (CSS, JS)
├── Config/               # Configuration (appsettings.json, .csproj)
├── Program.cs            # Application entry point (minimal hosting)
├── DatabaseInitializer.cs # Auto-bootstrap database on startup
└── README.md             # Project documentation
```

---

## Setup Process

1. **Prerequisites**: .NET 8 SDK, SQLite
2. **Database Initialization**: DatabaseInitializer.cs runs on startup
3. **Run**: `dotnet run` launches HTTPS server
4. **Access**: Navigate to `https://localhost:5001`

---

## Testing the Application

### Manual Testing Steps
1. Create new permits via `/Permit/Create`
2. View dashboard at `/` with summary cards
3. Click "Audit" button to see history modal
4. Approve/Reject permits via status buttons
5. View full audit trail at `/Audit`

### Data Verification
```sql
-- Check permit summary
SELECT * FROM vw_PermitSummary;

-- Verify trigger logging
SELECT * FROM AuditLogs ORDER BY ModifiedAt DESC;

-- Check indexes are used
EXPLAIN QUERY PLAN SELECT * FROM Permits WHERE Status = 'Pending';
```

---

## Production Considerations

### For PostgreSQL Migration
- Replace `vw_PermitSummary` with `CREATE VIEW` syntax
- Add PostgreSQL `LISTEN/NOTIFY` for real-time updates
- Use connection pooling with NpgsqlConnection

### For Enterprise Deployment
- Add authentication/authorization middleware
- Implement role-based access control
- Add database migration scripts
- Enable detailed audit reason capture

---

## Credits

Created by Principal .NET Developer as an enterprise reference application demonstrating:
- Clean Architecture patterns
- Dapper performance optimization
- SQLite enterprise-ready patterns
- Audit-compliant design