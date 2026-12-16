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
start "" cmd /c "timeout /t 2 >nul & start http://localhost:%PORT%/?online"
bun server/index.mjs
pause
