#!/usr/bin/env bash
set -euo pipefail

mkdir -p /var/lib/hbase-data/hbase /var/lib/hbase-data/zookeeper

cleanup() {
  echo "Stopping Apache HBase Master and Thrift..."
  "${HBASE_HOME}/bin/hbase" master stop || true
}
trap cleanup SIGTERM SIGINT

echo "Starting Apache HBase 2.5.8 Master & embedded ZooKeeper..."
"${HBASE_HOME}/bin/hbase" master start &
MASTER_PID=$!

echo "Waiting for HBase Master port 16000..."
for i in $(seq 1 45); do
  if nc -z 127.0.0.1 16000 >/dev/null 2>&1; then
    echo "HBase Master is listening on 16000."
    break
  fi
  if ! kill -0 "${MASTER_PID}" >/dev/null 2>&1; then
    echo "HBase Master exited unexpectedly!"
    exit 1
  fi
  sleep 2
done

echo "Starting Apache HBase Thrift v1 server on 0.0.0.0:9090..."
exec "${HBASE_HOME}/bin/hbase" thrift start -p 9090 -b 0.0.0.0
