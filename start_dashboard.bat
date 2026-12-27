@echo off
cd /d "%~dp0"
echo ===================================================
echo   Khaiz Fit - Personal Running ^& Recomp Dashboard
echo ===================================================
echo.
echo   Buka di Laptop          : http://localhost:5050
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /C:"IPv4"') do (
  for /f "tokens=* delims= " %%b in ("%%a") do echo   Buka di iPhone ^(1 Wi-Fi^): http://%%b:5050
)
echo.
echo   Akun awal: khaiz / lari10k
echo   Jangan tutup jendela ini selama dashboard dipakai.
echo ===================================================
start "" "http://localhost:5050"
"C:\Users\ADVAN\AppData\Local\Programs\Python\Python312\python.exe" app.py
pause
