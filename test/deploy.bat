@echo off
cd /d %~dp0
echo Logging in to Firebase...
call firebase login
echo.
echo Deploying to Firebase Hosting...
call firebase deploy --project=test-zone-187e6
pause
