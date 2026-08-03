using GovAudit360.Repositories;
using Microsoft.AspNetCore.Mvc;

namespace GovAudit360.Controllers;

public class AuditController : Controller
{
    private readonly IPermitRepository _permitRepository;

    public AuditController(IPermitRepository permitRepository)
    {
        _permitRepository = permitRepository;
    }

    [HttpGet]
    public async Task<IActionResult> Index()
    {
        var auditHistory = await _permitRepository.GetAuditHistoryAsync(0);
        return View(auditHistory);
    }

    [HttpGet]
    public async Task<IActionResult> ByPermit(int permitId)
    {
        var auditHistory = await _permitRepository.GetAuditHistoryAsync(permitId);
        return View(auditHistory);
    }
}