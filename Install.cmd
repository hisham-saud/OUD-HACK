@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
echo OUD-HACK 0.1.0 - Windows x64 setup
if not exist "tools\build.mjs" goto :incomplete
if not exist "package-lock.json" goto :incomplete
if exist "Windows" goto :existing
if exist "app" goto :existing
if exist "node_modules" goto :existing
if exist ".setup" goto :existing
if /i "%PROCESSOR_ARCHITECTURE%"=="AMD64" goto :platformOK
if /i "%PROCESSOR_ARCHITEW6432%"=="AMD64" goto :platformOK
echo This package requires x64 Windows.
goto :failed

:platformOK
echo Downloading Node.js 24.24.0 for this folder only...
mkdir ".setup" || goto :failed
set "archive=.setup\node.zip"
"%SystemRoot%\System32\curl.exe" --fail --location --proto "=https" --proto-redir "=https" --retry 3 --output "%archive%" "https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip"
if errorlevel 1 goto :failed
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; if ([BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([IO.File]::ReadAllBytes('.setup\node.zip'))).Replace('-','') -ne '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc') {throw 'Node.js archive checksum mismatch'}"
if errorlevel 1 goto :failed
"%SystemRoot%\System32\tar.exe" -xf "%archive%" -C ".setup"
if errorlevel 1 goto :failed
set "nodeDir=%CD%\.setup\node-v24.24.0-win-x64"
if not exist "%nodeDir%\node.exe" goto :failed
set "PATH=%nodeDir%;%PATH%"
set "npm_config_audit=false"
set "npm_config_fund=false"
set "npm_config_update_notifier=false"
echo Installing locked dependencies and checking OUD-HACK...
for %%S in ("ci --include=dev" "test" "run build" "run verify") do (
    "%nodeDir%\node.exe" "%nodeDir%\node_modules\npm\bin\npm-cli.js" %%~S
    if errorlevel 1 goto :failed
)
echo Setup passed. Open Windows\Oud-Hack.exe and keep the Windows folder together.
popd
if /i not "%~1"=="--quiet" pause
exit /b 0

:incomplete
echo Extract the full ZIP first.
goto :failed
:existing
echo Use a new folder for setup. To open an installed copy, use Windows\Oud-Hack.exe.
:failed
echo Setup stopped. See docs\setup.md for the manual installation steps.
popd
if /i not "%~1"=="--quiet" pause
exit /b 1
