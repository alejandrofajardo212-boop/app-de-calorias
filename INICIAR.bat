@echo off
chcp 65001 >nul
title FitPlato
cd /d "%~dp0"
echo.
echo  ==== FitPlato ====
echo.
where node >/dev/null 2>nul
if errorlevel 1 (
  echo  No encontre Node.js. Instalalo desde https://nodejs.org ^(version LTS^) y vuelve a abrir este archivo.
  pause
  exit /b
)
if not exist node_modules (
  echo  Instalando dependencias por primera vez, espera 1-2 minutos...
  call npm install
)
if not exist .env.local (
  copy .env.example .env.local >nul
  echo  Cree el archivo .env.local. Abrelo y pega tu clave ANTHROPIC_API_KEY para activar la IA.
)
echo.
echo  Abriendo http://localhost:3000  ^(para cerrar la app, cierra esta ventana^)
start "" /min cmd /c "timeout /t 8 >nul & start http://localhost:3000"
call npm run dev
pause
