using System.Data;
using Dapper;
using GovAudit360.Models;
using Microsoft.Data.Sqlite;

namespace GovAudit360.Repositories;

public class AuditRepository : IAuditRepository
{
    private readonly string _connectionString;

    public AuditRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("GovAuditDb");
    }

    private IDbConnection CreateConnection()
    {
        return new SqliteConnection(_connectionString);
    }

    public async Task<List<AuditLog>> GetByPermitIdAsync(int permitId)
    {
        const string sql = @"
            SELECT * FROM AuditLogs 
            WHERE PermitId = @PermitId 
            ORDER BY ModifiedAt DESC";

        using var connection = CreateConnection();
        return (await connection.QueryAsync<AuditLog>(sql, new { PermitId = permitId })).AsList();
    }

    public async Task<List<AuditLog>> GetAllAsync()
    {
        const string sql = @"
            SELECT al.*, p.PermitNumber 
            FROM AuditLogs al 
            INNER JOIN Permits p ON al.PermitId = p.PermitId 
            ORDER BY al.ModifiedAt DESC";

        using var connection = CreateConnection();
        return (await connection.QueryAsync<AuditLog>(sql)).AsList();
    }
}