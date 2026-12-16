@echo off
chcp 65001 >nul
title Vong Quay May Man Giang Sinh - NOEL Lucky Wheel
cd /d "%~dp0"

echo.
echo ============================================================
echo   DANG KHOI CHAY VONG QUAY MAY MAN GIANG SINH...
echo ============================================================
echo.
echo   - Khong can cai dat them bat ky phan mem nao.
echo   - Neu Windows Firewall hoi quyen truy cap mang,
echo     hay bam "Allow access" (Cho phep) de dien thoai
echo     cung Wi-Fi quet duoc ma QR.
echo   - KHONG TAT cua so den nay trong luc dang chay su kien.
echo.

if not exist "runtime\node.exe" (
    echo [LOI] Khong tim thay file runtime\node.exe trong thu muc!
    pause
    exit /b 1
)

REM Tu dong mo trinh duyet sau 2 giay
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"

"runtime\node.exe" "server\index.js"

echo.
echo Server da dung lai. Nhan phim bat ky de thoat...
pause >nul
