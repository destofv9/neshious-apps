# Neshious PC Scripts

Safe Windows tools by Neshious. Double-click to run; where noted, right-click > **Run as administrator**. None delete Documents, Downloads, Pictures, Desktop or personal files.

| Script | What it does | When to use | Warning |
|---|---|---|---|
| 01-Network-Fix | Flush DNS, renew IP, reset Winsock/IP stack | No internet, DNS errors, WiFi connected but no browsing | Admin. Restart PC after |
| 02-System-Repair | DISM RestoreHealth + SFC scan | Crashes, corrupt Windows, weird errors | Admin, internet, 10-30 min. Don't close |
| 03-Disk-Space-Report | Drive free space + largest profile folders, saves report to Desktop | Disk full, finding space hogs | Deletes nothing |
| 04-Battery-Report | powercfg battery health report, opens in browser | Laptop battery draining fast | Compare Design vs Full Charge capacity |
| 05-Startup-Apps | Lists startup programs, opens Task Manager | Slow boot | Disable only apps you recognize |
| 06-Update-All-Apps | winget lists then (with your Y) updates all apps | Keeping apps current | Close apps being updated |
| 07-Shutdown-Timer | Shutdown in 30/60/120 min or cancel | Downloads overnight, sleep timer | Save work first |
| 08-Backup-Documents | Robocopy Documents/Desktop/Pictures to chosen drive | Before repairs, weekly backup | Copy only, deletes nothing. Check drive letter |
| 09-WiFi-Info | Network name, signal %, IP address | Weak/slow WiFi checks | Shows no passwords |
| 10-PC-Info | CPU, cores, RAM, GPU, Windows build | Knowing your specs | Read-only |
| 11-Game-Mode | High performance / balanced power plan + opens Game Mode settings | Before gaming, restore after | Admin. High performance uses more battery |
| 12-Privacy-Clean | Clears Recent list, Run history, clipboard | Shared PC privacy | Files themselves untouched |

Plus earlier: **Neshious-PC-Cleaner.bat** (in GitHub `scripts/`) for cache/temp cleaning.

Tip: run 03 first to see space, 05 for slow boot, 06 weekly, 08 before any repair.
