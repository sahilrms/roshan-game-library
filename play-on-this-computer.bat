@echo off
rem Double-click this file to play Roshan's Game Library on this computer.
rem It starts a tiny local web server and opens the library in your browser.
rem Close the black window when you are finished playing.
cd /d "%~dp0"
echo.
echo  Starting Roshan's Game Library...
echo  If your browser does not open, go to:  http://localhost:8123/
echo  Close this window to stop.
echo.
start "" http://localhost:8123/
python -m http.server 8123
if errorlevel 1 (
  echo.
  echo  Could not start. Please make sure Python is installed (python.org^), then try again.
  pause
)
