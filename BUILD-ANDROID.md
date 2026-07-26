# CD-Read 安卓打包指南（本机专用）

> 适用环境：Windows，Android Studio 装在 `E:\08_devtools\androidstudio\`，
> 系统 `JAVA_HOME` 指向 JDK 8（**不用于构建**），构建一律走 Android Studio 自带 JDK 21。

## 0. 前置（已确认就绪）
- `android/` 原生工程已生成（`npx cap add android` 执行过）
- `local.properties` 已指向 SDK：`C:\Users\Administrator\AppData\Local\Android\Sdk`
- Android Studio 自带 JDK 21：`E:\08_devtools\androidstudio\jbr`（≥ 17，可用）
- ⚠️ **禁止**在 Git Bash 跑 `./gradlew`：`JAVA_HOME` 是 JDK 8，会编译失败。

## 1. 刷新 web 资源（改过 `src/` 后必做）
```bash
cd E:\01_code\02_myself\cd-read
npm run build        # tsc 类型检查 + vite 生产构建 → dist/
npx cap sync android # 把 dist/ 同步进 android/app/src/main/assets/public
```

## 2. 用 Android Studio 打开原生工程
- 启动：`E:\08_devtools\androidstudio\bin\studio64.exe`
- `File → Open`，选中目录 `E:\01_code\02_myself\cd-read\android`，确认。
- 首次打开会下载 Gradle 发行版与依赖（需联网，几分钟），状态栏显示
  **“Gradle sync finished”** 后再继续。
- 若提示缺少 SDK Platform / Build-Tools：
  `File → Settings → Android SDK → SDK Platform` 勾选 **API 34+**，`SDK Tools`
  勾选 **Android SDK Build-Tools** 与 **Android SDK Platform-Tools` → Apply。

> 不要走 `npx cap open android`：Studio 在自定义路径，Capacitor 可能找不到它。
> 手动 Open 最稳。

## 3. 运行 / 安装（调试包，自动签名）
**方式 A · 真机**
1. 手机：设置 → 关于本机 → 连点“版本号”7 次开启开发者选项 →
   开发者选项 → 开启“USB 调试”。
2. USB 连接电脑，手机弹窗点“允许”。
3. Studio 顶部运行下拉应选到该设备 → 点绿色 ▶（或 `Shift+F10`）。
   自动安装 `app-debug.apk` 并启动。

**方式 B · 模拟器**
1. `Tools → Device Manager → Create device` → 选机型（如 Pixel 7）
   → 选系统镜像 **API 34/35** → Next → Finish。
2. 顶部下拉选该模拟器 → 点 ▶ 运行。

## 4. 导出 APK 文件（可分享 / 手动安装）
- `Build → Build Bundle(s) / APK(s) → Build APK(s)`
- 完成后右下角通知 “APK(s) generated” → 路径：
  `E:\01_code\02_myself\cd-read\android\app\build\outputs\apk\debug\app-debug.apk`
- 调试 APK 已被 Studio 自动签名，可直接安装
  （手机需允许“未知来源”安装）。

## 5. 发布到应用商店（AAB + 自有签名）
- `Build → Generate Signed Bundle / APK → Android App Bundle (AAB)`
- 首次：`Create new…` 生成 keystore（**牢记密码与别名，丢失无法更新应用**）
- 产物：`android\app\build\outputs\bundle\release\app-release.aab`
- 上传 Google Play / 国内商店均用 AAB。

## 6. 可选：命令行构建（需先切 JDK）
若坚持用命令行（一般没必要），先让 Gradle 用 Studio 的 JDK：
```bash
export JAVA_HOME="E:/08_devtools/androidstudio/jbr"
cd E:\01_code\02_myself\cd-read\android
./gradlew assembleDebug        # 调试 APK
./gradlew assembleRelease      # 发布包（需先在 build.gradle 配 signingConfigs）
```

## 7. 应用信息（来自 capacitor.config.ts）
- `appId`: `com.purereader.app`
- `appName`: `纯净阅读`
- 权限：仅网络 + 本地存储（已最小化，无广告/推送）
