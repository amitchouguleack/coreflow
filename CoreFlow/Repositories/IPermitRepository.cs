using GovAudit360.Models;

public interface IPermitRepository
{
    Task<List<Permit>> GetAllAsync();
    Task<Permit?> GetByIdAsync(int id);
    Task<PermitSummary> GetSummaryAsync();
    Task<int> CreateAsync(Permit permit);
    Task<bool> UpdateStatusAsync(int permitId, string status, int userId);
    Task<List<AuditLog>> GetAuditHistoryAsync(int permitId);
}