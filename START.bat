@echo off
rem LUNIX ISEKAI WORLD — launcher for Windows. Double-click this file.
setlocal
cd /d "%~dp0"
title LUNIX ISEKAI WORLD
echo.
echo  ============ LUNIX ISEKAI WORLD ============
echo.
echo   1. Main  - versi satu berkas (disarankan)
echo   2. Main  - lewat server lokal (mode pengembangan)
echo   3. BUILD  - buat ulang versi satu berkas
echo   0. Keluar
echo.
set /p PIL=Pilihan Anda: 
if "%PIL%"=="1" goto single
if "%PIL%"=="2" goto serve
if "%PIL%"=="3" goto build
if "%PIL%"=="0" exit /b 0
goto end

:single
if not exist "dist\LUNIX-ISEKAI-WORLD.html" (
  echo Berkas tunggal belum ada. Membangun dulu...
  where node >nul 2>nul
  if errorlevel 1 (
    echo Node.js tidak ditemukan. Membuka index.html dari folder utama sebagai gantinya.
    start "" "index.html"
    goto end
  )
  call node tools\build.js
  if errorlevel 1 goto fail
)
start "" "dist\LUNIX-ISEKAI-WORLD.html"
goto end

:serve
where node >nul 2>nul
if errorlevel 1 goto nonode
echo Server berjalan di http://localhost:8080  (tutup jendela ini atau tekan Ctrl+C untuk berhenti)
start "" http://localhost:8080
call node tools\serve.js 8080
goto end

:build
where node >nul 2>nul
if errorlevel 1 goto nonode
call node tools\build.js
if errorlevel 1 goto fail
echo.
echo Selesai. Berkas tunggal ada di: dist\LUNIX-ISEKAI-WORLD.html
pause
goto end

:nonode
echo Node.js belum terpasang. Pasang dari https://nodejs.org (LTS) lalu jalankan lagi,
echo atau cukup buka index.html langsung dari folder ini - tidak butuh Node untuk bermain.
pause
goto end

:fail
echo.
echo Build gagal. Baca pesan di atas, lalu jalankan BUILD.bat lagi.
pause

:end
endlocal
