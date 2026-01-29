# 字体文件说明

## 所需字体

本游戏需要以下字体文件：

1. **Orbitron-Bold.ttf** - 主要UI字体
2. **ShareTechMono-Regular.ttf** - 代码/数字字体

## 获取方式

### 方式1：从Google Fonts下载（推荐）

1. 访问 [Google Fonts](https://fonts.google.com/)
2. 搜索 "Orbitron"，选择 "Bold" 字重，下载字体文件
3. 搜索 "Share Tech Mono"，选择 "Regular" 字重，下载字体文件
4. 将下载的文件重命名为上述文件名，放置在当前目录

### 方式2：使用系统字体作为后备方案

游戏已实现后备方案，如果找不到字体文件将使用系统默认字体。

### 方式3：使用脚本下载（如果网络可用）

可以运行以下命令尝试下载（需要curl）：

```bash
# 下载Orbitron字体
curl -L "https://fonts.google.com/download?family=Orbitron" -o orbitron.zip
unzip orbitron.zip static/Orbitron-Bold.ttf
mv static/Orbitron-Bold.ttf .
rm -rf static orbitron.zip

# 下载Share Tech Mono字体
curl -L "https://fonts.google.com/download?family=Share%20Tech%20Mono" -o sharetechmono.zip
unzip sharetechmono.zip static/ShareTechMono-Regular.ttf
mv static/ShareTechMono-Regular.ttf .
rm -rf static sharetechmono.zip
```

## 当前状态

当前目录下的 `.ttf` 文件是占位符空文件。在实际运行游戏前，需要替换为真正的字体文件。

## 字体授权

两种字体都是开源字体，可免费用于商业项目：
- Orbitron: SIL Open Font License
- Share Tech Mono: SIL Open Font License