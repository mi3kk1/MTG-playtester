@echo off
rem Starts the game server for online play (needs Bun: https://bun.sh) and opens the game in the browser.
cd /d "%~dp0"
where bun >nul 2>nul
if errorlevel 1 if exist "%USERPROFILE%\.bun\bin\bun.exe" set "PATH=%USERPROFILE%\.bun\bin;%PATH%"
where bun >nul 2>nul
if errorlevel 1 (
  echo Bun is not installed. Install it in PowerShell with:
  echo   powershell -c "irm bun.sh/install.ps1 ^| iex"
  echo and then start this file again.
  pause
  exit /b 1
)
if "%PORT%"=="" set PORT=8080
rem accounts live in .\data; plain http in the home network, so the login cookie may not require HTTPS here
if "%DATA_DIR%"=="" set "DATA_DIR=%~dp0data"
if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"
if "%COOKIE_SECURE%"=="" set COOKIE_SECURE=0
set "PUBLIC_URL=http://localhost:%PORT%"
set "URL=http://localhost:%PORT%/"
rem first start: the link that creates your admin account is opened instead of the game
bun server/admin.mjs users 2>nul | findstr /c:" admin " >nul
if errorlevel 1 (
  for /f "tokens=1" %%L in ('bun server/admin.mjs setup ^| findstr /c:"welcome#"') do set "URL=%%L"
  echo First start: create your admin account in the browser window that opens.
)
start "" cmd /c "timeout /t 2 >nul & start %URL%"
bun server/index.mjs
pause
