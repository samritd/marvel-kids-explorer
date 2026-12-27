# Marvel Universe Explorer (Kids Edition) — Local HTTP Server Launcher
Set-Location -Path $PSScriptRoot

$lanIp = (
    Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
        $_.IPAddress -notlike '127.*' -and
        $_.IPAddress -notlike '169.254.*' -and
        $_.PrefixOrigin -ne 'WellKnown'
    } |
    Sort-Object -Property InterfaceMetric |
    Select-Object -First 1 -ExpandProperty IPAddress
)

if (-not $lanIp) {
    $lanIp = 'localhost'
}

Write-Host "============================================================" -ForegroundColor Yellow
Write-Host "  Marvel Universe Explorer (Kids Edition) - Local Server" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Open on this PC:   http://localhost:8080" -ForegroundColor White
Write-Host "  Open on iPad WiFi: http://${lanIp}:8080" -ForegroundColor Green
Write-Host ""
Write-Host "  Keep this window open while using the app on iPad Safari." -ForegroundColor Gray
Write-Host "  Press Ctrl+C to stop the server." -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host ""

python -m http.server 8080 --bind 0.0.0.0
