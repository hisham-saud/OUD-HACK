param([switch]$Verify)
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if ($env:OS -ne 'Windows_NT') { throw 'The desktop build requires Windows.' }
    $version = & node -p "process.versions.node"
    if ($LASTEXITCODE -ne 0 -or [version]$version -lt [version]'24.14.0') {
        throw 'Install Node.js 24.24 x64 with npm first.'
    }
    function Invoke-OudInstallStep {
        param([string[]]$Options)
        & npm.cmd @Options
        if ($LASTEXITCODE -ne 0) { throw "npm $Options failed" }
    }
    Invoke-OudInstallStep -Options @('ci','--no-audit','--no-fund')
    Invoke-OudInstallStep -Options @('test')
    Invoke-OudInstallStep -Options @('run','build')
    if ($Verify) { Invoke-OudInstallStep -Options @('run','verify') }
    Write-Host 'Ready. Open Windows\Oud-Hack.exe'
} finally {
    Pop-Location
}

