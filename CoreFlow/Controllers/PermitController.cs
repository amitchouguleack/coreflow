using GovAudit360.Models;
using GovAudit360.Repositories;
using Microsoft.AspNetCore.Mvc;

namespace GovAudit360.Controllers;

public class PermitController : Controller
{
    private readonly IPermitRepository _permitRepository;

    public PermitController(IPermitRepository permitRepository)
    {
        _permitRepository = permitRepository;
    }

    [HttpGet]
    public async Task<IActionResult> Index()
    {
        var permits = await _permitRepository.GetAllAsync();
        var summary = await _permitRepository.GetSummaryAsync();
        ViewBag.Summary = summary;
        return View(permits);
    }

    [HttpGet]
    public async Task<IActionResult> Details(int id)
    {
        var permit = await _permitRepository.GetByIdAsync(id);
        if (permit == null)
            return NotFound();

        var auditHistory = await _permitRepository.GetAuditHistoryAsync(id);
        ViewBag.AuditHistory = auditHistory;
        return View(permit);
    }

    [HttpGet]
    public IActionResult Create()
    {
        return View();
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(Permit permit)
    {
        if (!ModelState.IsValid)
            return View(permit);

        permit.Status = "Pending";
        permit.SubmittedAt = DateTime.UtcNow;
        permit.CreatedAt = DateTime.UtcNow;
        permit.PermitNumber = $"PERMIT-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(1000, 9999)}";

        await _permitRepository.CreateAsync(permit);
        TempData["Success"] = "Permit created successfully";
        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> UpdateStatus(int id, string status)
    {
        var result = await _permitRepository.UpdateStatusAsync(id, status, 1);
        if (!result)
            TempData["Error"] = "Permit not found";
        
        return RedirectToAction(nameof(Index));
    }
}