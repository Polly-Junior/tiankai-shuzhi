#!/bin/bash
cd "$(dirname "$0")/admin-panel/server" && npm run dev &
cd "$(dirname "$0")/admin-panel/client" && npm run dev &
sleep 3
open http://localhost:3000
wait
