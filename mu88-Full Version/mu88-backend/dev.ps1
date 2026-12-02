param(
    [int]$Port = 8081,
    [switch]$InitializeDemoAccounts
)
$ErrorActionPreference = "Stop"
if ($Port -lt 1 -or $Port -gt 65535) { throw "Invalid port." }
$passwordFile = Join-Path $PSScriptRoot ".secrets\demo-login-password.txt"
$names = @("SERVER_PORT", "SERVER_ADDRESS", "SERVER_SSL_ENABLED", "MU88_DEMO_PASSWORD")
$previous = @{}
foreach ($name in $names) {
    $previous[$name] = [Environment]::GetEnvironmentVariable($name, "Process")
}
try {
    $env:SERVER_PORT = "$Port"
    $env:SERVER_ADDRESS = "0.0.0.0"
    $env:SERVER_SSL_ENABLED = "true"
    if ($InitializeDemoAccounts) {
        if (-not (Test-Path $passwordFile)) {
            if (-not (Test-Path (Split-Path $passwordFile -Parent))) { throw "Initialize Oracle secrets first." }
            $bytes = New-Object byte[] 16
            $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
            try { $random.GetBytes($bytes) } finally { $random.Dispose() }
            $password = "Mu88!" + ([BitConverter]::ToString($bytes)).Replace("-", "")
            [System.IO.File]::WriteAllText($passwordFile, $password, (New-Object System.Text.UTF8Encoding $false))
        }
        $env:MU88_DEMO_PASSWORD = [System.IO.File]::ReadAllText($passwordFile).Trim()
        Write-Output "Demo login password is in .secrets/demo-login-password.txt. Existing usable passwords are never reset."
    }
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot "oracle.ps1") backend
    exit $LASTEXITCODE
} finally {
    foreach ($name in $names) {
        [Environment]::SetEnvironmentVariable($name, $previous[$name], "Process")
    }
}
