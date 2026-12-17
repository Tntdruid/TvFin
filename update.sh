#!/bin/bash
# Pulls the latest version from GitHub and installs it on one or more TVs.
# Usage:  ./update.sh 192.168.1.50 192.168.1.51   (saved in .tv-ip, so next time ./update.sh is enough)
# The IPs given replace the saved ones. A TV that fails (e.g. turned off) doesn't stop the others.
set -e

# In a function, so bash has read the whole script before git pull may replace it
main() {
    local root ip ok=() off=() failed=()
    root="$(cd "$(dirname "$0")" && pwd)"
    cd "$root"

    if [ $# -eq 0 ] && [ -f .tv-ip ]; then set -- $(tr -d '\r' < .tv-ip); fi
    if [ $# -eq 0 ]; then echo "Usage: ./update.sh <tv-ip> [<tv-ip> ...]"; exit 1; fi
    for ip in "$@"; do
        if ! [[ "$ip" =~ ^[A-Za-z0-9.-]+$ ]] || [[ "$ip" == -* ]]; then echo "Not an IP address: $ip"; exit 1; fi
    done
    printf '%s\n' "$@" > .tv-ip

    echo "==> Pulling latest version from GitHub..."
    git pull --ff-only

    for ip in "$@"; do
        echo
        echo "==> TV $ip"
        # 26101 is the port Developer Mode listens on; a TV that is off would otherwise hold things up
        if ! timeout 5 bash -c "exec 3<>/dev/tcp/$ip/26101" 2>/dev/null; then
            echo "No answer – skipped."
            off+=("$ip")
        elif "$root/install.sh" "$ip"; then ok+=("$ip"); else failed+=("$ip"); fi
    done

    echo
    if [ ${#ok[@]} -gt 0 ]; then echo "Updated: ${ok[*]}"; fi
    if [ ${#off[@]} -gt 0 ]; then
        echo "No answer: ${off[*]}  (is the TV on, with Developer Mode enabled?)"
    fi
    if [ ${#failed[@]} -gt 0 ]; then
        echo "Install failed: ${failed[*]}  (the TV answers; see the error above)"
    fi
    if [ $((${#off[@]} + ${#failed[@]})) -gt 0 ]; then
        echo "Run ./update.sh again when it is fixed."
        exit 1
    fi
}
main "$@"; exit
