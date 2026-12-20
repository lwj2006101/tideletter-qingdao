@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 潮汐来信 · 中国石油大学（华东） 静态站点服务
echo.
echo   潮汐来信 · 中国石油大学（华东）
echo   正在启动静态站点服务，请保持此窗口开启...
echo.
python serve.py
echo.
echo   服务已停止。
pause
