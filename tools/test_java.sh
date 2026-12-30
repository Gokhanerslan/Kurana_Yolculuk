#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS; mkdir -p build/jtest
javac -encoding UTF-8 -d build/jtest android/src/app/kuranayolculuk/Tekrarci.java android/test/TekrarciTest.java
java -Dstdout.encoding=UTF-8 -cp build/jtest app.kuranayolculuk.TekrarciTest
