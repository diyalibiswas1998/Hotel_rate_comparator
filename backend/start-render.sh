#!/bin/sh
set -e

# 1. Start Temporal dev server locally inside the container
/root/.temporalio/bin/temporal server start-dev --ip 127.0.0.1 &

# 2. Wait for Temporal gRPC port 7233 to be ready
sleep 4

# 3. Start the Temporal Worker in the background
node dist/temporal/worker.js &

# 4. Run Express in the foreground on Render's $PORT
exec node dist/server.js