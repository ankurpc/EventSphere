# Stop any existing processes on 5000 or 8000
$ports = @(5000, 8000)
foreach ($p in $ports) {
    $conns = Get-NetTCPConnection -LocalPort $p -ErrorAction SilentlyContinue
    if ($conns) {
        foreach ($c in $conns) {
            Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
        }
    }
}
Start-Sleep -Seconds 1

Write-Host "Starting EventSphere Optimizer (Port 8000)..."
$pyProc = Start-Process -FilePath "C:\Users\ankur\AppData\Local\Programs\Python\Python312\python.exe" `
    -ArgumentList "main.py" `
    -WorkingDirectory "C:\Users\ankur\Downloads\Eventsphere\optimizer" `
    -WindowStyle Hidden `
    -PassThru

Write-Host "Starting EventSphere Web & Backend (Port 5000)..."
$nodeProc = Start-Process -FilePath "C:\Program Files\nodejs\node.exe" `
    -ArgumentList "src/server.js" `
    -WorkingDirectory "C:\Users\ankur\Downloads\Eventsphere\backend" `
    -WindowStyle Hidden `
    -PassThru

Start-Sleep -Seconds 4

Write-Host "`nActive TCP Listeners:"
Get-NetTCPConnection -LocalPort 5000, 8000 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State, OwningProcess

# Probe health
try {
    $res5000 = Invoke-RestMethod -Uri "http://127.0.0.1:5000/health" -TimeoutSec 3
    Write-Host "[OK] Port 5000 Web & API:" ($res5000 | ConvertTo-Json -Compress)
} catch {
    Write-Host "[FAIL] Port 5000:" $_.Exception.Message
}

try {
    $res8000 = Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" -TimeoutSec 3
    Write-Host "[OK] Port 8000 Optimizer:" ($res8000 | ConvertTo-Json -Compress)
} catch {
    Write-Host "[FAIL] Port 8000:" $_.Exception.Message
}

