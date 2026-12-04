# Prints the 16 ANSI colors and a mock build log for terminal screenshots.
for i in 0 1 2 3 4 5 6 7; do printf "\033[3${i}m color$i \033[9${i}m bright$i\033[0m\n"; done
printf "\033[32m✓\033[0m 128 tests passed  \033[33m⚠\033[0m 2 warnings  \033[31m✗\033[0m 0 failed\n"
