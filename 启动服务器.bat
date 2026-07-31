@echo off
chcp 65001 >nul
title 萌学乐园 - 本地服务器
echo.
echo   ╔══════════════════════════════════╗
echo   ║     🐣  萌 学 乐 园  🐣       ║
echo   ║   儿童英语启蒙学习工作台       ║
echo   ╚══════════════════════════════════╝
echo.
echo   正在启动服务器...
echo.

cd /d "%~dp0"

"C:\Users\Joey\.workbuddy\binaries\python\versions\3.13.12\python.exe" -m http.server 3000 --bind 0.0.0.0

pause
