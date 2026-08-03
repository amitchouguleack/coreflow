using Microsoft.Data.Sqlite;

namespace GovAudit360;

public class DatabaseInitializer
{
    private readonly string _connectionString;
    private readonly string _contentRoot;

    public DatabaseInitializer(IConfiguration configuration, IHostEnvironment environment)
    {
        _connectionString = configuration.GetConnectionString("GovAuditDb");
        _contentRoot = environment.ContentRootPath;
    }

    public async Task InitializeAsync()
    {
        var dbPath = new SqliteConnectionStringBuilder(_connectionString).DataSource;
        
        if (File.Exists(dbPath))
            return;

        var sqlFile = Path.Combine(_contentRoot, "sql", "init_database.sql");
        if (!File.Exists(sqlFile))
            return;

        using var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync();
        
        using var cmd = connection.CreateCommand();
        cmd.CommandText = await File.ReadAllTextAsync(sqlFile);
        
        var statements = cmd.CommandText.Split(new[] { ";\n", ";--", ";\r\n" }, StringSplitOptions.RemoveEmptyEntries);
        
        foreach (var statement in statements)
        {
            if (!string.IsNullOrWhiteSpace(statement))
            {
                using var stmt = connection.CreateCommand();
                stmt.CommandText = statement + ";";
                await stmt.ExecuteNonQueryAsync();
            }
        }
    }
}