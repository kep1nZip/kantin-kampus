#!/usr/bin/env bash
# Script sederhana: menampilkan informasi server Linux (dipakai untuk Tugas 11 no. 3).
# Cara pakai: chmod +x info.sh && ./info.sh
echo "=============================="
echo " INFO SERVER - Kantin Kampus"
echo "=============================="
echo "Waktu     : $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Hostname  : $(hostname)"
echo "OS        : $(. /etc/os-release && echo "$PRETTY_NAME")"
echo "Kernel    : $(uname -r)"
echo "Uptime    : $(uptime -p)"
echo "CPU       : $(nproc) vCPU"
echo "RAM       : $(free -h | awk '/Mem:/ {print $3 " dipakai / " $2 " total"}')"
echo "Disk (/)  : $(df -h / | awk 'NR==2 {print $3 " dipakai / " $2 " total (" $5 ")"}')"
echo "IP privat : $(hostname -I | awk '{print $1}')"
echo "=============================="
