param(
    [Parameter(Mandatory = $true)]
    [string]$SqlFile
)
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$compose = Join-Path $root "compose.yaml"
$file = (Resolve-Path -LiteralPath $SqlFile).Path
if (-not $file.StartsWith($root + "\", [StringComparison]::OrdinalIgnoreCase)) {
    throw "SQL file must be inside mu88-backend."
}
$container = & docker compose --project-directory $root -f $compose ps -q oracle
if ($LASTEXITCODE -ne 0 -or -not $container) {
    throw "Oracle container is not running."
}
$id = [Guid]::NewGuid().ToString("N")
$remoteScript = "/tmp/mu88-run-$id.sh"
$remoteSql = "/tmp/mu88-$id.sql"
try {
    & docker cp (Join-Path $PSScriptRoot "run-sql.sh") "${container}:$remoteScript"
    if ($LASTEXITCODE -ne 0) { throw "Could not copy SQL runner." }
    & docker cp $file "${container}:$remoteSql"
    if ($LASTEXITCODE -ne 0) { throw "Could not copy SQL file." }
    & docker exec $container bash $remoteScript $remoteSql
    if ($LASTEXITCODE -ne 0) { throw "SQL failed. Review Oracle error above." }
} finally {
    & docker exec -u root $container rm -f $remoteScript $remoteSql
}
