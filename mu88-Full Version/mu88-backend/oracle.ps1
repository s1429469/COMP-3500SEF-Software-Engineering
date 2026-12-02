param(
    [ValidateSet("init", "start", "status", "check", "stop", "backend")]
    [string]$Action = "status"
)

$ErrorActionPreference = "Stop"
$compose = Join-Path $PSScriptRoot "compose.yaml"
$secretDirectory = Join-Path $PSScriptRoot ".secrets"
$adminSecret = Join-Path $secretDirectory "oracle-admin-password.txt"
$appSecret = Join-Path $secretDirectory "oracle-app-password.txt"

function Invoke-Compose {
    & docker compose --project-directory $PSScriptRoot -f $compose @args
    if ($LASTEXITCODE -ne 0) {
        throw "Docker command failed. Check Docker Desktop and the command output."
    }
}

function Assert-Secrets {
    if (-not (Test-Path $adminSecret) -or -not (Test-Path $appSecret)) {
        throw "Run oracle.ps1 init first. Do not replace secrets for an existing database."
    }
}

function New-DatabasePassword {
    $bytes = New-Object byte[] 24
    $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $random.GetBytes($bytes)
        return "Mu88A" + ([BitConverter]::ToString($bytes)).Replace("-", "")
    } finally {
        $random.Dispose()
    }
}

switch ($Action) {
    "init" {
        if ((Test-Path $adminSecret) -or (Test-Path $appSecret)) {
            throw "Secrets already exist. Refusing to overwrite database passwords."
        }
        New-Item -ItemType Directory -Path $secretDirectory -Force | Out-Null
        $encoding = New-Object System.Text.UTF8Encoding $false
        [System.IO.File]::WriteAllText($adminSecret, (New-DatabasePassword), $encoding)
        [System.IO.File]::WriteAllText($appSecret, (New-DatabasePassword), $encoding)
        Write-Output "Generated two independent local passwords in .secrets. Do not share or commit them."
    }
    "start" {
        Assert-Secrets
        Invoke-Compose up -d --wait --wait-timeout 600 oracle
        Invoke-Compose exec -T oracle bash /opt/mu88/check-oracle.sh
    }
    "status" {
        Invoke-Compose ps
    }
    "check" {
        Assert-Secrets
        Invoke-Compose exec -T oracle bash /opt/mu88/check-oracle.sh
    }
    "stop" {
        Invoke-Compose stop oracle
    }
    "backend" {
        Assert-Secrets
        $backendPort = 8080
        if ($env:SERVER_PORT) {
            if (-not [int]::TryParse($env:SERVER_PORT, [ref]$backendPort) -or
                $backendPort -lt 1 -or $backendPort -gt 65535) {
                throw "SERVER_PORT must be an integer between 1 and 65535."
            }
        }
        $listeners = @(Get-NetTCPConnection -LocalPort $backendPort -State Listen `
            -ErrorAction SilentlyContinue)
        if ($listeners.Count -gt 0) {
            $processIds = ($listeners.OwningProcess | Sort-Object -Unique) -join ", "
            throw "Port $backendPort is already in use (PID: $processIds). Stop the old backend with Ctrl+C, or set SERVER_PORT to another free port. No process was stopped."
        }
        Invoke-Compose exec -T oracle bash /opt/mu88/check-oracle.sh
        $names = @("MU88_DB_URL", "MU88_DB_USERNAME", "MU88_DB_PASSWORD", "SPRING_PROFILES_ACTIVE")
        $previous = @{}
        foreach ($name in $names) {
            $previous[$name] = [Environment]::GetEnvironmentVariable($name, "Process")
        }
        try {
            $env:MU88_DB_URL = "jdbc:oracle:thin:@//127.0.0.1:1521/FREEPDB1"
            $env:MU88_DB_USERNAME = "mu88"
            $env:MU88_DB_PASSWORD = [System.IO.File]::ReadAllText($appSecret).Trim()
            $env:SPRING_PROFILES_ACTIVE = "oracle"
            & powershell -NoProfile -ExecutionPolicy Bypass -File `
                (Join-Path $PSScriptRoot "mvn.ps1") spring-boot:run
            if ($LASTEXITCODE -ne 0) {
                throw "Backend did not start successfully. Read the Spring Boot error above; expected port: $backendPort."
            }
        } finally {
            foreach ($name in $names) {
                [Environment]::SetEnvironmentVariable($name, $previous[$name], "Process")
            }
        }
    }
}
