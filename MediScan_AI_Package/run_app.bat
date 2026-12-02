@echo off
title MediScan AI - Doctor Prescription OCR
echo ===================================================
echo   Starting MediScan AI - Doctor Prescription OCR
echo ===================================================
python -m streamlit run app.py --server.port 8502 --server.fileWatcherType none
pause
