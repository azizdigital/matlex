#!/bin/bash
# Salin pustaka native sherpa-onnx v1.13.8 ke jniLibs. Guna: sherpa-libs.sh arm64-v8a [x86_64]
set -euo pipefail
V=1.13.8
curl -fsSL --retry 3 -o /tmp/so.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/v$V/sherpa-onnx-v$V-android.tar.bz2
mkdir -p /tmp/so && tar xjf /tmp/so.tar.bz2 -C /tmp/so
for abi in "$@"; do
  mkdir -p android/app/src/main/jniLibs/$abi
  cp $(find /tmp/so -path "*/$abi/*" -name '*.so') android/app/src/main/jniLibs/$abi/
  ls -la android/app/src/main/jniLibs/$abi
done
