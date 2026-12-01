---
name: guowubushi-ios-release
description: 为《过午不食》(GuowuBushiFasting) 归档 iOS Release、导出 IPA、用本机 App Store Connect 团队 API 密钥直传构建、查询 Apple 处理状态，以及按用户要求提交 App Review。适用于 Codex 或 Gemini 在持有项目和凭据的 Mac 上协助发布。
---

# 《过午不食》iOS 打包和 App Store Connect 上传

用户说“写流程、给我看看”时，只交付说明。“打包”交付本地 IPA。“上传 Connect”或“提交 Connect”把构建上传并核实处理结果。用户明确说“送审”时才提交 App Review。沿用已有销售范围和版本发布方式。

## 找到正确的 App

实际项目是含有 `App.tsx` 和 `ios/app.xcworkspace` 的 `GuowuBushiFasting/`。外层目录也有一套 Expo 配置。进入内层项目，读取 `app.json` 的 iOS 版本、构建号，以及 `eas.json` 中 `submit.production.ios` 的 App ID 和 Team ID。Bundle ID 应为 `com.guowu.fasting`，App Store Connect ID 为 `6762360504`。团队密钥可能被多个项目共用，上传目标以本 App 和实际归档为准。

对照 Xcode 工程的 `MARKETING_VERSION` 和 `CURRENT_PROJECT_VERSION`。已有待发版本时沿用。项目的 `scripts/bump-version.js patch` 会同时修改 iOS、Android 和营销版本，单独重传 iOS 构建时只处理本次所需的构建号。保留工作区已有改动。

## 本机密钥

在 Mac 上将环境变量 `ASC_CREDENTIALS_FILE` 指向已有的本地团队凭据 JSON。脚本读取字符串字段 `issuer_id`、`key_id` 和 `key_path`，可选字段 `team_id` 用于核对签名团队。`key_path` 指向 Apple 下载的 `.p8` 文件，可用绝对路径或相对 JSON 的路径。配置仅供本机进程读取。分享给 Gemini 时，只发送本 skill 目录或其 ZIP；凭据文件、私钥和 JWT 都留在持钥 Mac 上。

本地打包需要完整 Xcode、项目的 Node 依赖、CocoaPods 依赖和可用的 iOS 签名配置。两个脚本均使用 Python 3，查询 Apple API 时还需要 Python 的 `cryptography` 包。以下命令在项目根目录运行，将 `SKILL_DIR` 设为本文件所在目录的绝对路径。

## 打包和导出 IPA

```sh
python3 "$SKILL_DIR/scripts/xcode_release.py" archive
```

脚本使用 `xcodebuild archive`、workspace `ios/app.xcworkspace`、scheme `app`、配置 `Release` 和 `generic/platform=iOS`。产物写入 `build/release-ios/` 下的独立目录。把此次输出的完整 `.xcarchive` 路径设为 `ARCHIVE`。如果用户已指定一个归档，可以直接检查和导出。

```sh
python3 "$SKILL_DIR/scripts/xcode_release.py" inspect "$ARCHIVE"
python3 "$SKILL_DIR/scripts/xcode_release.py" export "$ARCHIVE"
```

检查会读取归档内 App 的实际版本、构建号、Bundle ID、平台、签名团队和 React Native 的 `main.jsbundle`。导出使用 `method=app-store-connect` 和 `destination=export`，保留构建号，输出可交付的 IPA 路径。

## 使用团队密钥直传 Connect

将已核对的营销版本和构建号分别设为 `VERSION` 和 `BUILD`。只需要上传时，可以从已验证的归档直接上传，省去本地导出 IPA 的一步。

```sh
python3 "$SKILL_DIR/scripts/xcode_release.py" upload "$ARCHIVE" --version "$VERSION" --build "$BUILD"
python3 "$SKILL_DIR/scripts/connect_status.py" --version "$VERSION" --build "$BUILD"
```

上传脚本会先查 Apple 是否已收录同一 iOS 版本和构建号，核对归档后用 `xcodebuild -exportArchive` 直传。导出选项是 `method=app-store-connect`、`destination=upload`、`manageAppVersionAndBuildNumber=false`。认证参数是 `-authenticationKeyPath`、`-authenticationKeyID`、`-authenticationKeyIssuerID` 和 `-allowProvisioningUpdates`。只查密钥能否读取目标 App 时，运行无参数的 `connect_status.py` 即可。

上传中断或返回状态不明时，先查 Connect 的 Build Uploads 或 TestFlight。查询脚本的 `NOT_VISIBLE` 表示构建尚未出现在 Builds 接口，有可能仍在处理。若苹果已接收，继续查原构建；确认上传失败后再按具体错误处理。以 `VALID` 确认处理完成。`FAILED` 或 `INVALID` 时查看 Apple 的处理消息。汇报时写清版本、构建号和 Apple 实际返回的状态。[Apple 上传说明](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/)

## 用户要求送审时

在 App Store Connect 选择《过午不食》的目标 iOS 版本，绑定已处理的同一构建，补齐本次版本必填资料。点 **Add for Review** 后核对草稿中包含的项目，再点 **Submit for Review**。以 **Waiting for Review** 或 **In Review** 确认苹果已收到提交。若出现待声明的合规问题，根据待发版本的实际功能和销售地区填写；需要运营者判断的内容交由用户确认。[Apple 送审步骤](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app)
