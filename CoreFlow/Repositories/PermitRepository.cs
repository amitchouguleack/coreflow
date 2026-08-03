using System.Data;
using Dapper;
using GovAudit360.Models;
using Microsoft.Data.Sqlite;

namespace GovAudit360.Repositories;

public class PermitRepository : IPermitRepository
{
    private readonly string _connectionString;

    public PermitRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("GovAuditDb");
    }

    private IDbConnection CreateConnection()
    {
        return new SqliteConnection(_connectionString);
    }

    public async Task<List<Permit>> GetAllAsync()
    {
        const string sql = @"
            SELECT p.*, u.Username as SubmitterName 
            FROM Permits p 
            LEFT JOIN Users u ON p.SubmittedById = u.UserId 
            ORDER BY p.SubmittedAt DESC";

        using var connection = CreateConnection();
        var results = await connection.QueryAsync<dynamic>(sql);
        var permits = new List<Permit>();
        foreach (var row in results)
        {
            permits.Add(new Permit
            {
                PermitId = row.PermitId,
                PermitNumber = row.PermitNumber,
                Title = row.Title,
                Description = row.Description,
                Status = row.Status,
                SubmittedById = row.SubmittedById,
                SubmittedAt = row.SubmittedAt,
                ApprovedAt = row.ApprovedAt,
                ApprovedById = row.ApprovedById,
                CreatedAt = row.CreatedAt
            });
        }
        return permits;
    }

    public async Task<Permit?> GetByIdAsync(int id)
    {
        const string sql = @"
            SELECT p.*, u.Username as SubmitterName 
            FROM Permits p 
            LEFT JOIN Users u ON p.SubmittedById = u.UserId 
            WHERE p.PermitId = @Id";

        using var connection = CreateConnection();
        var row = await connection.QuerySingleOrDefaultAsync<dynamic>(sql, new { Id = id });
        if (row == null) return null;
        
        return new Permit
        {
            PermitId = row.PermitId,
            PermitNumber = row.PermitNumber,
            Title = row.Title,
            Description = row.Description,
            Status = row.Status,
            SubmittedById = row.SubmittedById,
            SubmittedAt = row.SubmittedAt,
            ApprovedAt = row.ApprovedAt,
            ApprovedById = row.ApprovedById,
            CreatedAt = row.CreatedAt
        };
    }

    public async Task<PermitSummary> GetSummaryAsync()
    {
        using var connection = CreateConnection();
        
        var result = await connection.QuerySingleAsync<PermitSummary>(
            "SELECT * FROM vw_PermitSummary");
        
        return result;
    }

    public async Task<int> CreateAsync(Permit permit)
    {
        const string sql = @"
            INSERT INTO Permits (PermitNumber, Title, Description, Status, SubmittedById, SubmittedAt, CreatedAt)
            VALUES (@PermitNumber, @Title, @Description, @Status, @SubmittedById, @SubmittedAt, @CreatedAt);
            SELECT last_insert_rowid();";

        using var connection = CreateConnection();
        return await connection.ExecuteScalarAsync<int>(sql, permit);
    }

    public async Task<bool> UpdateStatusAsync(int permitId, string status, int userId)
    {
        using var connection = CreateConnection();
        
        var oldStatus = await connection.QuerySingleOrDefaultAsync<string>(
            "SELECT Status FROM Permits WHERE PermitId = @PermitId", 
            new { PermitId = permitId });
        
        if (oldStatus == null)
            return false;

        const string updateSql = @"
            UPDATE Permits 
            SET Status = @Status,
                ApprovedAt = CASE WHEN @Status = 'Approved' THEN CURRENT_TIMESTAMP ELSE ApprovedAt END,
                ApprovedById = CASE WHEN @Status = 'Approved' THEN @UserId ELSE ApprovedById END,
                UpdatedAt = CURRENT_TIMESTAMP
            WHERE PermitId = @PermitId";

        await connection.ExecuteAsync(updateSql, new { PermitId = permitId, Status = status, UserId = userId });
        
        const string auditSql = @"
            INSERT INTO AuditLogs (PermitId, OldStatus, NewStatus, ModifiedBy, ModifiedAt)
            VALUES (@PermitId, @OldStatus, @NewStatus, @ModifiedBy, CURRENT_TIMESTAMP)";

        await connection.ExecuteAsync(auditSql, new { PermitId = permitId, OldStatus = oldStatus, NewStatus = status, ModifiedBy = userId });

        return true;
    }

    public async Task<List<AuditLog>> GetAuditHistoryAsync(int permitId)
    {
        const string sql = @"
            SELECT * FROM AuditLogs 
            WHERE PermitId = @PermitId 
            ORDER BY ModifiedAt DESC";

        using var connection = CreateConnection();
        return (await connection.QueryAsync<AuditLog>(sql, new { PermitId = permitId })).AsList();
    }
}