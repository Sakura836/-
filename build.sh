#!/usr/bin/env bash
set -e

# [v1.3.9] 自动从 manifest.json 读 version, 避免硬编码
VERSION=$(grep '"version"' manifest.json | cut -d'"' -f4)

# 清理旧文件
rm -f zhihu-retro-reader-v${VERSION}.zip zhihu-retro-reader.zip

# 打包扩展（含 icon 文件）
zip -r zhihu-retro-reader-v${VERSION}.zip \
  manifest.json \
  content.js \
  style.css \
  icon16.png \
  icon48.png \
  icon128.png

echo "打包完成: zhihu-retro-reader-v${VERSION}.zip"
