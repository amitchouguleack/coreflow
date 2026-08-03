using GovAudit360.Models;

public interface IAuditRepository
{
    Task<List<AuditLog>> GetByPermitIdAsync(int permitId);
    Task<List<AuditLog>> GetAllAsync();
}