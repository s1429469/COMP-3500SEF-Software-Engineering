$ErrorActionPreference = "Stop"
$mavenHome = Join-Path $PSScriptRoot ".tools\apache-maven-3.9.11"
$mavenJar = Join-Path $mavenHome "boot\plexus-classworlds-2.9.0.jar"
if (-not (Test-Path $mavenJar)) {
    throw "Project Maven is missing. See README.md for installation instructions."
}
if (-not $env:JAVA_HOME) {
    $javac = (Get-Command javac -ErrorAction Stop).Source
    $env:JAVA_HOME = Split-Path (Split-Path $javac -Parent) -Parent
}
$java = Join-Path $env:JAVA_HOME "bin\java.exe"
$repository = Join-Path $PSScriptRoot ".tools\repository"
& $java "-Dmaven.home=$mavenHome" "-Dmaven.multiModuleProjectDirectory=$PSScriptRoot" `
    "-Dclassworlds.conf=$mavenHome\bin\m2.conf" `
    -classpath $mavenJar org.codehaus.plexus.classworlds.launcher.Launcher `
    --batch-mode --no-transfer-progress "-Dmaven.repo.local=$repository" `
    -f (Join-Path $PSScriptRoot "pom.xml") @args
exit $LASTEXITCODE
