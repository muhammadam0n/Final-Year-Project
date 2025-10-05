#!/bin/bash
echo "Stopping any existing Node.js processes..."
pkill -f node 2>/dev/null || true

echo "Waiting for processes to terminate..."
sleep 2

echo "Starting the server..."
npm start
