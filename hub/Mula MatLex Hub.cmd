@echo off
rem MatLex Hub - klik dua kali untuk mula. Kali pertama akan memasang (perlukan internet).
cd /d "%~dp0"
title MatLex Hub
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum dipasang. Muat turun versi LTS dari https://nodejs.org kemudian cuba lagi.
  start "" https://nodejs.org
  pause
  exit /b 1
)
if not exist node_modules (
  echo Memasang MatLex Hub kali pertama, sila tunggu...
  call npm install
  if errorlevel 1 (
    echo Pemasangan gagal. Semak sambungan internet dan cuba lagi.
    pause
    exit /b 1
  )
)
echo MatLex Hub sedang bermula. Tetingkap ini boleh diminimumkan.
call npm start
