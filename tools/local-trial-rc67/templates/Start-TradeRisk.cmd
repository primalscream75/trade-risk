@echo off
setlocal
cd /d "%~dp0"
where py.exe >nul 2>nul
if errorlevel 1 goto nopy
py -3 -c "import sys; sys.exit(0 if sys.version_info >= (3,8) else 1)" >nul 2>nul
if errorlevel 1 goto nopy
py -3 "%~dp0serve_local.py" %*
if errorlevel 1 pause
exit /b
:nopy
echo Python 3.8+ with the Windows py launcher is required.
echo No installation or configuration change was performed.
echo If you already have Python but no py launcher, use its python.exe explicitly:
echo python serve_local.py
echo Otherwise ask for setup help. No administrator rights are needed.
pause
exit /b 1
