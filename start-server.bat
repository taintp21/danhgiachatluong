@echo off
setlocal
title May chu - Phan mem danh gia chat luong

cd /d "%~dp0"

echo ================================================
echo   MAY CHU - PHAN MEM DANH GIA CHAT LUONG
echo ================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Chua tim thay Node.js.
  echo Hay cai Node.js 22.12 tro len, sau do mo lai file nay.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo [LOI] Chua co thu vien cua may chu.
  echo Hay mo Terminal tai thu muc nay va chay:
  echo     npm ci
  echo Sau khi cai dat xong, hay chay lai file start-server.bat.
  echo.
  pause
  exit /b 1
)

if not exist ".env" (
  echo [LOI] Chua co file .env.
  echo Hay tao file .env tu .env.example, sau do:
  echo   - Dat AUTH_SECRET thanh chuoi ngau nhien rieng.
  echo   - Dat API_HOST=0.0.0.0
  echo   - Dat LOCAL_ONLY=0
  echo.
  pause
  exit /b 1
)

rem Dam bao backend lang nghe tren mang LAN.
set "API_HOST=0.0.0.0"
set "LOCAL_ONLY=0"
set "NODE_ENV=production"

echo Dang khoi dong backend...
echo Dia chi lang nghe: 0.0.0.0:3001 (mac dinh)
echo Kiem tra: http://127.0.0.1:3001/api/health
echo.
echo Giu cua so nay mo trong suot thoi gian may chu hoat dong.
echo Nhan Ctrl+C de dung may chu.
echo.

call npm run server:start

if errorlevel 1 (
  echo.
  echo [LOI] May chu da dung do gap loi. Hay kiem tra thong bao ben tren.
  pause
)

endlocal
