@echo off
rem LUNIX ISEKAI WORLD — production build: inlines CSS, scripts and images into
rem dist\LUNIX-ISEKAI-WORLD.html (one file, works from any folder, no server needed).
setlocal
cd /d "%~dp0"
title LUNIX ISEKAI WORLD — BUILD
echo.
echo ===== BUILD LUNIX ISEKAI WORLD =====
echo.
where node >nul 2>nul
if errorlevel 1 goto nonode
call node tools\build.js
if errorlevel 1 goto fail
echo.
echo Selesai. Hasil: dist\LUNIX-ISEKAI-WORLD.html
echo (Jalankan dist\LUNIX-ISEKAI-WORLD.html lewat START.bat, atau buka langsung.)
echo.
pause
exit /b 0

:nonode
echo Node.js belum terpasang. Pasang dari https://nodejs.org (pilih versi LTS),
echo lalu jalankan BUILD.bat lagi. Tidak perlu "npm install" - game ini tidak
echo memiliki dependensi.
pause
exit /b 1

:fail
echo.
echo Build gagal. Baca pesan error di atas.
pause
exit /b 1
