namespace GovAudit360.Models;

public class AuditLog
{
    public int AuditId { get; set; }
    public int PermitId { get; set; }
    public string OldStatus { get; set; } = string.Empty;
    public string NewStatus { get; set; } = string.Empty;
    public int ModifiedBy { get; set; }
    public DateTime ModifiedAt { get; set; }
    public string? Reason { get; set; }
}