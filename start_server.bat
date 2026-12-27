@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================================
echo   Marvel Universe Explorer (Kids Edition) - Local Server
echo ============================================================
echo.

for /f "usebackq delims=" %%i in (`powershell -NoProfile -Command "$ips = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.PrefixOrigin -ne 'WellKnown' } | Sort-Object -Property InterfaceMetric; if ($ips) { $ips[0].IPAddress } else { 'localhost' }"`) do set "LAN_IP=%%i"

echo   Open on this PC:   http://localhost:8080
echo   Open on iPad WiFi: http://%LAN_IP%:8080
echo.
echo   Keep this window open while using the app on iPad Safari.
echo   Press Ctrl+C to stop the server.
echo ============================================================
echo.

python -m http.server 8080 --bind 0.0.0.0
pause
