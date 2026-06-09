#!/usr/bin/env bash
set -e

# 清理旧文件
VERSION="1.3.1"
rm -f zhihu-retro-reader-v${VERSION}.zip zhihu-retro-reader.zip

# 打包扩展
zip -r zhihu-retro-reader-v${VERSION}.zip manifest.json content.js style.css

echo "打包完成: zhihu-retro-reader-v${VERSION}.zip"