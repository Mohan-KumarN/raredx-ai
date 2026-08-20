Write-Host "Starting RareDx AI..." -ForegroundColor Cyan

# Open Docker Desktop first
Write-Host "Opening Docker Desktop..." -ForegroundColor Yellow
Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"

# Wait for Docker to start
Write-Host "Waiting for Docker to start (30 seconds)..." -ForegroundColor Yellow
Start-Sleep -Seconds 30

# Start databases
Write-Host "Starting databases..." -ForegroundColor Yellow
docker compose up postgres chromadb -d

# Wait for databases
Write-Host "Waiting for databases..." -ForegroundColor Yellow
Start-Sleep -Seconds 15

# Check databases
docker compose ps

# Activate venv and start backend
Write-Host "Starting backend..." -ForegroundColor Green
.\venv\Scripts\activate
cd backend
python -m uvicorn main:app --reload --port 8000