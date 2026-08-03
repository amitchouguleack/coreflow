from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, File, UploadFile
from fastapi.responses import HTMLResponse, StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func

from database import engine, Base, get_db
from models import LogAudit
from schemas import AuditResponse, SystemStatsResponse, TextMaskRequest
from masking_utils import mask_text_line, _AsyncFileAdapter


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield


app = FastAPI(
    title="LogShield",
    description="Automated Sensitive Data Masking Engine for Secure Log Processing",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "LogShield Engine", "version": "1.0.0"}


@app.post("/api/mask-file")
async def mask_file(
    file: UploadFile = File(...), db: AsyncSession = Depends(get_db)
):
    """Streams a large log file line-by-line, masks all PII, records audit metrics,
    and streams back the sanitized file with zero memory overhead.
    """
    filename = file.filename or "unknown.log"

    counts_totals = {
        "EMAIL": 0,
        "PHONE": 0,
        "CREDIT_CARD": 0,
        "SSN": 0,
        "IP_ADDRESS": 0,
        "API_SECRET": 0,
    }
    file_size = 0

    async def generate_masked_stream():
        nonlocal counts_totals, file_size
        chunk_size = 65536
        total_redactions_local = 0

        adapter = _AsyncFileAdapter(file)
        buffer = ""

        while True:
            chunk = await adapter.read(chunk_size)
            if not chunk:
                break
            file_size += len(chunk)

            if isinstance(chunk, bytes):
                text_chunk = chunk.decode("utf-8", errors="ignore")
            else:
                text_chunk = chunk

            buffer += text_chunk
            lines = buffer.splitlines(keepends=True)

            if buffer.endswith(("\r", "\n")) or not buffer:
                buffer = ""
            else:
                buffer = lines.pop()

            for line in lines:
                masked_line, line_counts = mask_text_line(line)
                for k, v in line_counts.items():
                    if k in counts_totals:
                        counts_totals[k] += v
                        total_redactions_local += v
                yield masked_line.encode("utf-8")

        if buffer:
            masked_line, line_counts = mask_text_line(buffer)
            for k, v in line_counts.items():
                if k in counts_totals:
                    counts_totals[k] += v
                    total_redactions_local += v
            yield masked_line.encode("utf-8")

        audit_record = LogAudit(
            filename=filename,
            file_size=file_size,
            total_redactions=total_redactions_local,
            email_count=counts_totals["EMAIL"],
            phone_count=counts_totals["PHONE"],
            credit_card_count=counts_totals["CREDIT_CARD"],
            ssn_count=counts_totals["SSN"],
            ip_count=counts_totals["IP_ADDRESS"],
            secret_count=counts_totals["API_SECRET"],
            status="SUCCESS",
        )
        db.add(audit_record)
        await db.commit()

    return StreamingResponse(
        generate_masked_stream(),
        media_type="text/plain",
        headers={
            "Content-Disposition": f"attachment; filename=masked_{filename}"
        },
    )


@app.post("/api/mask-text")
async def mask_text(
    payload: TextMaskRequest, db: AsyncSession = Depends(get_db)
):
    """Masks sensitive PII in raw text snippet and records audit telemetry."""
    lines = payload.text.splitlines(keepends=True)
    masked_lines = []
    totals = {
        "EMAIL": 0,
        "PHONE": 0,
        "CREDIT_CARD": 0,
        "SSN": 0,
        "IP_ADDRESS": 0,
        "API_SECRET": 0,
    }

    for line in lines:
        masked_line, counts = mask_text_line(line)
        masked_lines.append(masked_line)
        for k, v in counts.items():
            if k in totals:
                totals[k] += v

    total_redactions = sum(totals.values())
    file_size = len(payload.text.encode("utf-8"))

    audit_record = LogAudit(
        filename="snippet_input.txt",
        file_size=file_size,
        total_redactions=total_redactions,
        email_count=totals["EMAIL"],
        phone_count=totals["PHONE"],
        credit_card_count=totals["CREDIT_CARD"],
        ssn_count=totals["SSN"],
        ip_count=totals["IP_ADDRESS"],
        secret_count=totals["API_SECRET"],
        status="SUCCESS",
    )
    db.add(audit_record)
    await db.commit()
    await db.refresh(audit_record)

    return {
        "original_text": payload.text,
        "masked_text": "".join(masked_lines),
        "redaction_summary": totals,
        "total_redactions": total_redactions,
        "audit_id": audit_record.id,
    }


@app.get("/api/audits", response_model=SystemStatsResponse)
async def get_audits(db: AsyncSession = Depends(get_db)):
    """Returns system telemetry statistics, aggregate breakdown, and recent audit logs."""
    result = await db.execute(
        select(LogAudit).order_by(LogAudit.created_at.desc()).limit(50)
    )
    audits = result.scalars().all()

    total_files_res = await db.execute(select(func.count(LogAudit.id)))
    total_files = total_files_res.scalar() or 0

    total_redactions_res = await db.execute(
        select(func.sum(LogAudit.total_redactions))
    )
    total_redactions = total_redactions_res.scalar() or 0

    email_res = await db.execute(select(func.sum(LogAudit.email_count)))
    phone_res = await db.execute(select(func.sum(LogAudit.phone_count)))
    cc_res = await db.execute(select(func.sum(LogAudit.credit_card_count)))
    ssn_res = await db.execute(select(func.sum(LogAudit.ssn_count)))
    ip_res = await db.execute(select(func.sum(LogAudit.ip_count)))
    secret_res = await db.execute(select(func.sum(LogAudit.secret_count)))

    category_breakdown = {
        "EMAIL": email_res.scalar() or 0,
        "PHONE": phone_res.scalar() or 0,
        "CREDIT_CARD": cc_res.scalar() or 0,
        "SSN": ssn_res.scalar() or 0,
        "IP_ADDRESS": ip_res.scalar() or 0,
        "API_SECRET": secret_res.scalar() or 0,
    }

    recent_audits = [AuditResponse.model_validate(a) for a in audits]

    return SystemStatsResponse(
        total_files=total_files,
        total_redactions=total_redactions,
        category_breakdown=category_breakdown,
        recent_audits=recent_audits,
    )


@app.get("/", response_class=HTMLResponse)
async def serve_ui():
    """Single-Page UI Dashboard for LogShield."""
    return """<!DOCTYPE html>
<html lang="en" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>LogShield | Automated Sensitive Data Masking Engine</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        darker: '#090d16',
                        card: '#111827',
                        bordercolor: '#1f2937',
                    }
                }
            }
        }
    </script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body class="bg-darker text-gray-100 min-h-screen font-sans antialiased selection:bg-emerald-500 selection:text-white">
    <!-- Header -->
    <header class="border-b border-bordercolor bg-card/50 backdrop-blur sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div class="flex items-center space-x-3">
                <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    <i class="fa-solid fa-shield-halved text-gray-950 text-xl font-bold"></i>
                </div>
                <div>
                    <h1 class="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                        LogShield <span class="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">Zero-Cost Security Gateway</span>
                    </h1>
                    <p class="text-xs text-gray-400">Production-Grade Automated PII Masking Engine</p>
                </div>
            </div>
            <div class="flex items-center space-x-4">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    Engine Active ($0 Cloud Budget)
                </span>
            </div>
        </div>
    </header>

    <!-- Main Container -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <!-- Metrics Grid -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div class="bg-card border border-bordercolor rounded-2xl p-5 shadow-sm hover:border-emerald-500/30 transition-all">
                <div class="flex items-center justify-between text-gray-400 mb-2">
                    <span class="text-xs font-semibold uppercase tracking-wider">Total Files Processed</span>
                    <i class="fa-solid fa-file-shield text-emerald-400"></i>
                </div>
                <div class="text-3xl font-extrabold text-white" id="metric-total-files">0</div>
                <div class="text-xs text-emerald-400 mt-1 flex items-center gap-1"><i class="fa-solid fa-arrow-up"></i> Stream processed securely</div>
            </div>
            <div class="bg-card border border-bordercolor rounded-2xl p-5 shadow-sm hover:border-emerald-500/30 transition-all">
                <div class="flex items-center justify-between text-gray-400 mb-2">
                    <span class="text-xs font-semibold uppercase tracking-wider">Total Sensitive Redactions</span>
                    <i class="fa-solid fa-user-secret text-emerald-400"></i>
                </div>
                <div class="text-3xl font-extrabold text-white" id="metric-total-redactions">0</div>
                <div class="text-xs text-emerald-400 mt-1 flex items-center gap-1"><i class="fa-solid fa-shield"></i> PII Neutralized</div>
            </div>
            <div class="bg-card border border-bordercolor rounded-2xl p-5 shadow-sm hover:border-emerald-500/30 transition-all">
                <div class="flex items-center justify-between text-gray-400 mb-2">
                    <span class="text-xs font-semibold uppercase tracking-wider">Most Targeted PII</span>
                    <i class="fa-solid fa-chart-pie text-teal-400"></i>
                </div>
                <div class="text-xl font-bold text-white truncate" id="metric-top-pii">EMAIL / IP</div>
                <div class="text-xs text-gray-400 mt-1">Regex pattern matches</div>
            </div>
            <div class="bg-card border border-bordercolor rounded-2xl p-5 shadow-sm hover:border-emerald-500/30 transition-all">
                <div class="flex items-center justify-between text-gray-400 mb-2">
                    <span class="text-xs font-semibold uppercase tracking-wider">Memory Overhead</span>
                    <i class="fa-solid fa-bolt text-amber-400"></i>
                </div>
                <div class="text-3xl font-extrabold text-white">O(1)</div>
                <div class="text-xs text-amber-400 mt-1">Constant chunk streaming</div>
            </div>
        </div>

        <!-- Interaction Hub (Tabs for File Upload vs Text Snippet) -->
        <div class="bg-card border border-bordercolor rounded-2xl shadow-xl overflow-hidden">
            <div class="border-b border-bordercolor px-6 py-4 flex items-center justify-between bg-gray-900/50">
                <div class="flex space-x-2">
                    <button onclick="switchTab('file')" id="tab-file" class="px-4 py-2 rounded-xl text-sm font-semibold transition-all bg-emerald-500 text-gray-950 shadow-md shadow-emerald-500/20">
                        <i class="fa-solid fa-file-arrow-up mr-2"></i> Log File Streamer (.log, .txt)
                    </button>
                    <button onclick="switchTab('text')" id="tab-text" class="px-4 py-2 rounded-xl text-sm font-semibold transition-all text-gray-400 hover:text-white hover:bg-gray-800">
                        <i class="fa-solid fa-code mr-2"></i> Instant Text Snippet
                    </button>
                </div>
                <span class="text-xs text-gray-400 hidden sm:inline">Optimized RegEx Engine</span>
            </div>

            <!-- File Upload Section -->
            <div id="panel-file" class="p-6 space-y-6">
                <div class="border-2 border-dashed border-bordercolor hover:border-emerald-500/50 rounded-2xl p-8 text-center transition-all bg-gray-900/30 cursor-pointer relative" id="drop-zone" onclick="document.getElementById('file-input').click()">
                    <input type="file" id="file-input" class="hidden" accept=".log,.txt,.json,.csv" onchange="handleFileSelect(event)">
                    <div class="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mx-auto flex items-center justify-center mb-4 text-emerald-400 text-2xl">
                        <i class="fa-solid fa-cloud-arrow-up"></i>
                    </div>
                    <h3 class="text-lg font-semibold text-white mb-1">Click to upload log file or drag & drop</h3>
                    <p class="text-xs text-gray-400 max-w-md mx-auto mb-4">Supports massive multi-gigabyte log files with asynchronous streaming & zero memory crashes.</p>
                    <span class="inline-block px-4 py-1.5 rounded-xl bg-gray-800 text-xs font-mono text-emerald-400 border border-bordercolor" id="file-name-display">No file selected</span>
                </div>
                <div class="flex justify-end">
                    <button onclick="uploadAndMaskFile()" id="btn-upload" disabled class="px-6 py-3 rounded-xl bg-emerald-500 text-gray-950 font-bold text-sm shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2">
                        <i class="fa-solid fa-shield-cat"></i> Process & Download Sanitized Log
                    </button>
                </div>
            </div>

            <!-- Text Snippet Section -->
            <div id="panel-text" class="p-6 space-y-6 hidden">
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div class="space-y-2">
                        <label class="text-xs font-semibold uppercase tracking-wider text-gray-400">Raw Input Text (with PII)</label>
                        <textarea id="raw-text-input" rows="8" class="w-full bg-gray-900 border border-bordercolor rounded-xl p-4 text-sm font-mono text-gray-200 focus:outline-none focus:border-emerald-500 transition-all placeholder:text-gray-600" placeholder="e.g. User alice.smith@enterprise.com logged in from 192.168.1.50 with phone 555-019-2834 and token sec_live_9f83a7c1b2d4e5f6."></textarea>
                    </div>
                    <div class="space-y-2">
                        <label class="text-xs font-semibold uppercase tracking-wider text-gray-400">Masked Output (Sanitized)</label>
                        <textarea id="masked-text-output" rows="8" readonly class="w-full bg-gray-900/80 border border-bordercolor rounded-xl p-4 text-sm font-mono text-emerald-400 focus:outline-none transition-all placeholder:text-gray-600" placeholder="Sanitized output will appear here..."></textarea>
                    </div>
                </div>
                <div class="flex items-center justify-between">
                    <div id="snippet-stats" class="text-xs text-gray-400 font-mono"></div>
                    <button onclick="processTextSnippet()" class="px-6 py-3 rounded-xl bg-emerald-500 text-gray-950 font-bold text-sm shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition-all flex items-center gap-2">
                        <i class="fa-solid fa-wand-magic-sparkles"></i> Mask Snippet PII
                    </button>
                </div>
            </div>
        </div>

        <!-- Category Breakdown Stats -->
        <div class="bg-card border border-bordercolor rounded-2xl p-6 shadow-xl space-y-4">
            <h3 class="text-base font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-chart-bar text-emerald-400"></i> Redaction Category Breakdown
            </h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4" id="category-cards">
                <!-- Populated via JS -->
            </div>
        </div>

        <!-- Audit History Table -->
        <div class="bg-card border border-bordercolor rounded-2xl shadow-xl overflow-hidden">
            <div class="px-6 py-4 border-b border-bordercolor flex items-center justify-between bg-gray-900/50">
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                    <i class="fa-solid fa-clock-rotate-left text-emerald-400"></i> Audit History & Telemetry
                </h3>
                <button onclick="loadDashboardData()" class="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold">
                    <i class="fa-solid fa-rotate"></i> Refresh
                </button>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-sm">
                    <thead>
                        <tr class="border-b border-bordercolor text-gray-400 font-semibold bg-gray-900/30 text-xs uppercase tracking-wider">
                            <th class="py-3 px-6">ID</th>
                            <th class="py-3 px-6">Filename / Source</th>
                            <th class="py-3 px-6">File Size</th>
                            <th class="py-3 px-6">Redactions</th>
                            <th class="py-3 px-6">Timestamp (UTC)</th>
                            <th class="py-3 px-6">Status</th>
                        </tr>
                    </thead>
                    <tbody id="audit-table-body" class="divide-y divide-bordercolor font-mono text-xs">
                        <tr>
                            <td colspan="6" class="py-6 text-center text-gray-500">Loading audit records...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </main>

    <!-- Footer -->
    <footer class="border-t border-bordercolor py-6 mt-12 text-center text-xs text-gray-500">
        <p>LogShield Engine &bull; 100% Free Production-Grade Security Gateway &bull; Built with FastAPI & SQLAlchemy Async</p>
    </footer>

    <!-- JavaScript Application Logic -->
    <script>
        let selectedFile = null;

        function switchTab(tab) {
            const fileBtn = document.getElementById('tab-file');
            const textBtn = document.getElementById('tab-text');
            const filePanel = document.getElementById('panel-file');
            const textPanel = document.getElementById('panel-text');

            if (tab === 'file') {
                fileBtn.className = 'px-4 py-2 rounded-xl text-sm font-semibold transition-all bg-emerald-500 text-gray-950 shadow-md shadow-emerald-500/20';
                textBtn.className = 'px-4 py-2 rounded-xl text-sm font-semibold transition-all text-gray-400 hover:text-white hover:bg-gray-800';
                filePanel.classList.remove('hidden');
                textPanel.classList.add('hidden');
            } else {
                textBtn.className = 'px-4 py-2 rounded-xl text-sm font-semibold transition-all bg-emerald-500 text-gray-950 shadow-md shadow-emerald-500/20';
                fileBtn.className = 'px-4 py-2 rounded-xl text-sm font-semibold transition-all text-gray-400 hover:text-white hover:bg-gray-800';
                textPanel.classList.remove('hidden');
                filePanel.classList.add('hidden');
            }
        }

        function handleFileSelect(event) {
            const file = event.target.files[0];
            if (file) {
                selectedFile = file;
                document.getElementById('file-name-display').innerText = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
                document.getElementById('btn-upload').disabled = false;
            }
        }

        async function uploadAndMaskFile() {
            if (!selectedFile) return;
            const btn = document.getElementById('btn-upload');
            const originalText = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Streaming & Masking...';

            const formData = new FormData();
            formData.append('file', selectedFile);

            try {
                const response = await fetch('/api/mask-file', {
                    method: 'POST',
                    body: formData
                });

                if (!response.ok) throw new Error('Masking failed');

                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `masked_${selectedFile.name}`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);

                loadDashboardData();
                alert('Log file successfully masked and downloaded!');
            } catch (err) {
                console.error(err);
                alert('Error processing log file.');
            } finally {
                btn.disabled = false;
                btn.innerHTML = originalText;
            }
        }

        async function processTextSnippet() {
            const text = document.getElementById('raw-text-input').value;
            if (!text.trim()) {
                alert('Please enter some text to mask.');
                return;
            }

            try {
                const res = await fetch('/api/mask-text', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text })
                });

                if (!res.ok) throw new Error('Failed to mask text');
                const data = await res.json();

                document.getElementById('masked-text-output').value = data.masked_text;
                document.getElementById('snippet-stats').innerText = `Total Redactions: ${data.total_redactions} | Audit ID: #${data.audit_id}`;
                loadDashboardData();
            } catch (err) {
                console.error(err);
                alert('Error masking text snippet.');
            }
        }

        async function loadDashboardData() {
            try {
                const res = await fetch('/api/audits');
                if (!res.ok) return;
                const data = await res.json();

                document.getElementById('metric-total-files').innerText = data.total_files;
                document.getElementById('metric-total-redactions').innerText = data.total_redactions;

                // Find top PII category
                let topCat = 'N/A';
                let maxVal = -1;
                for (const [cat, val] of Object.entries(data.category_breakdown)) {
                    if (val > maxVal) {
                        maxVal = val;
                        topCat = cat;
                    }
                }
                document.getElementById('metric-top-pii').innerText = topCat;

                // Render Category Cards
                const catContainer = document.getElementById('category-cards');
                catContainer.innerHTML = '';
                for (const [cat, count] of Object.entries(data.category_breakdown)) {
                    catContainer.innerHTML += `
                        <div class="bg-gray-900/60 border border-bordercolor rounded-xl p-4 text-center">
                            <div class="text-xs text-gray-400 font-sans font-semibold mb-1">${cat}</div>
                            <div class="text-2xl font-extrabold text-emerald-400">${count}</div>
                        </div>
                    `;
                }

                // Render Audit Table
                const tbody = document.getElementById('audit-table-body');
                tbody.innerHTML = '';
                if (data.recent_audits.length === 0) {
                    tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-gray-500">No audit records found yet. Upload a log or test a snippet!</td></tr>`;
                    return;
                }

                data.recent_audits.forEach(audit => {
                    tbody.innerHTML += `
                        <tr class="hover:bg-gray-800/50 transition-all">
                            <td class="py-3 px-6 text-emerald-400">#${audit.id}</td>
                            <td class="py-3 px-6 text-white truncate max-w-xs" title="${audit.filename}">${audit.filename}</td>
                            <td class="py-3 px-6 text-gray-400">${(audit.file_size / 1024).toFixed(1)} KB</td>
                            <td class="py-3 px-6 font-bold text-emerald-400">${audit.total_redactions}</td>
                            <td class="py-3 px-6 text-gray-400">${new Date(audit.created_at).toISOString().replace('T', ' ').substring(0, 19)}</td>
                            <td class="py-3 px-6"><span class="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">${audit.status}</span></td>
                        </tr>
                    `;
                });
            } catch (err) {
                console.error('Failed to load dashboard data:', err);
            }
        }

        // Load telemetry on start
        window.addEventListener('DOMContentLoaded', () => {
            loadDashboardData();
        });
    </script>
</body>
</html>
"""