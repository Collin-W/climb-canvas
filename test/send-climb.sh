#!/bin/bash
# Send a test climb to the server
# Usage: bash test/send-climb.sh [json-file]

FILE="${1:-$(dirname "$0")/sample-climb.json}"

curl -s -X POST http://localhost:8080/api/climb \
  -H "Content-Type: application/json" \
  -d @"$FILE" | python3 -m json.tool 2>/dev/null || cat
