@echo off
title Neshious PC Cleaner
color 0A
echo ==========================================
echo        NESHIOUS PC CLEANER
echo   Cleans cache/temp files only.
echo   Does NOT delete Documents, Downloads,
echo   Pictures, Desktop or personal files.
echo ==========================================
echo.
echo Close browsers/apps first for best results.
pause

echo.
echo [1/8] User temp files...
del /q /f /s "%TEMP%\*" 2>nul
for /d %%D in ("%TEMP%\*") do rd /s /q "%%D" 2>nul

echo [2/8] Windows temp files...
del /q /f /s "C:\Windows\Temp\*" 2>nul
for /d %%D in ("C:\Windows\Temp\*") do rd /s /q "%%D" 2>nul

echo [3/8] Prefetch...
del /q /f "C:\Windows\Prefetch\*" 2>nul

echo [4/8] Thumbnail cache...
del /q /f "%LocalAppData%\Microsoft\Windows\Explorer\thumbcache_*.db" 2>nul
del /q /f "%LocalAppData%\Microsoft\Windows\Explorer\iconcache_*.db" 2>nul

echo [5/8] Browser caches (Chrome, Edge, Brave, Firefox)...
for %%B in ("Google\Chrome" "Microsoft\Edge" "BraveSoftware\Brave-Browser") do (
  del /q /f /s "%LocalAppData%\%%~B\User Data\Default\Cache\*" 2>nul
  del /q /f /s "%LocalAppData%\%%~B\User Data\Default\Code Cache\*" 2>nul
  del /q /f /s "%LocalAppData%\%%~B\User Data\Default\GPUCache\*" 2>nul
)
for /d %%P in ("%AppData%\Mozilla\Firefox\Profiles\*") do (
  del /q /f /s "%%P\cache2\*" 2>nul
)

echo [6/8] Windows Update cache...
net stop wuauserv >nul 2>&1
del /q /f /s "C:\Windows\SoftwareDistribution\Download\*" 2>nul
net start wuauserv >nul 2>&1

echo [7/8] Recycle Bin...
rd /s /q C:\$Recycle.Bin 2>nul

echo [8/8] DNS cache...
ipconfig /flushdns >nul

echo.
echo ==========================================
echo   DONE! Cache/temp cleaning complete.
echo   Restart PC for full effect.
echo ==========================================
pause
