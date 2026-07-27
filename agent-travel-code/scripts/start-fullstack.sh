#!/bin/bash

# Backward-compatible wrapper for the standardized macOS/Linux startup entrypoint.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec "$SCRIPT_DIR/start-macos-linux.sh" "$@"
