# Windows setup · التثبيت على ويندوز

<div dir="rtl">

## حزمة التثبيت

1. نزّل <a href="https://github.com/hisham-saud/OUD-HACK/releases/download/v0.1.0/OUD-HACK-0.1.0-Windows-x64-Setup.zip">حزمة ويندوز 64 بت</a> وفكّ الضغط في مجلد جديد يمكنك الكتابة فيه. استخدم مسارًا قصيرًا.
2. شغّل <code>Install.cmd</code> وانتظر رسالة <code>Setup passed</code>. يحتاج التثبيت الأول إلى الإنترنت. ينزّل البرنامج أدواته داخل المجلد ويفحصها ويختبر التطبيق بحساب تجريبي معزول.
3. افتح <code>Windows\Oud-Hack.exe</code>. احتفظ بمجلد <code>Windows</code> كاملًا. احتفظ أيضًا بمجلد المشروع إذا كنت ستطلب من المساعد إضافة دروس لاحقًا.
4. المكتبة فارغة عند أول تشغيل. من <b>Library</b> اختر <b>Add or relink PDF</b> للقراءة المباشرة. للتدريب التفاعلي أعطِ المساعد الملف نفسه واطلب منه اتباع <a href="../AGENTS.md">دليل الاستيراد</a>.

عند الانتقال إلى إصدار جديد، أغلق التطبيق وانسخ مجلد <code>%APPDATA%\Oud-Hack</code> احتياطيًا قبل التثبيت في مجلد جديد. لا تحذف سجل التدريب لحل مشكلة في التثبيت.

</div>

## Windows x64 setup ZIP

Download the [v0.1.0 setup archive](https://github.com/hisham-saud/OUD-HACK/releases/download/v0.1.0/OUD-HACK-0.1.0-Windows-x64-Setup.zip) and `SHA256SUMS.txt` from the [release](https://github.com/hisham-saud/OUD-HACK/releases/tag/v0.1.0). Check the ZIP with `Get-FileHash -Algorithm SHA256 .\OUD-HACK-0.1.0-Windows-x64-Setup.zip` in PowerShell and compare the result with the published checksum.

1. Extract the entire ZIP into a fresh writable folder with a short path. Use 64-bit Windows with the built-in curl, tar and Windows PowerShell tools. Initial setup needs internet access.
2. Run `Install.cmd`. It downloads Node.js 24.24.0 x64 into `.setup`, checks the archive against the [upstream SHA-256 list](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt), installs the locked npm packages and Electron runtime, runs tests and packages the desktop locally. It leaves the system PATH unchanged. Agents can run `.\Install.cmd --quiet` to skip the final pause. Check the exit code.
3. After **Setup passed**, open `Windows\Oud-Hack.exe`. Keep the entire Windows folder together. The locally created executable is unsigned. Keep the source and tooling for future imports. The reader and playback work offline. Your coding assistant may require its own connection.

For later agent sessions after ZIP setup, make its Node tools available in the current PowerShell session from the extracted folder.

```powershell
$env:Path = (Resolve-Path '.\.setup\node-v24.24.0-win-x64').Path + ';' + $env:Path
node --version
npm.cmd --version
```

## Manual installation

Use this path for a fresh checkout with Node.js 24.24 x64 and npm 11 already installed. Run from the folder containing `package.json`. If you used the setup ZIP successfully, skip these steps.

```powershell
npm.cmd ci --include=dev --no-audit --no-fund
npm.cmd test
npm.cmd run build
npm.cmd run verify
```

Check each exit code before proceeding. Expect **Packaged desktop checks passed**. Where permitted, `.\tools\install.ps1 -Verify` runs the same workflow with the system Node installation. The desktop checks use their own temporary profile. For a normal interactive session open `.\Windows\Oud-Hack.exe`.

### PDF checks for agents

Python is optional for the reader. Use Python 3.12 for the resource audit and recovery tests. If the Python launcher is unavailable, substitute the absolute path of the Python 3.12 interpreter for `py -3.12`.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe tests\recovery.py
```

Follow [the import walkthrough](import.md) to prepare each book or song. The first launch opens an empty library. **Library → Add or relink PDF** adds a reading copy. Interactive playback requires a separate map of that exact edition.

## Updating, troubleshooting and local data

- If setup stops, read the first error. Check access to nodejs.org, the npm registry and GitHub release downloads. For an interrupted installation, extract into a new empty folder. Use the manual steps if the system lacks the Windows setup tools. Do not disable security checks.
- Keep the app closed when changing catalog files. Back up `%APPDATA%\Oud-Hack` or the absolute directory selected by `OUD_HACK_HOME`. It contains PDFs, maps, settings, practice history, revisions and custom samples. Keep it outside the checkout.
- If a PDF opens in reading mode, confirm that the original and registered edition have the same digest and the app and tools use the same profile. Restart normally after registration. If no audio is heard, check the output device, mixer and selected accompaniment. Missing Windows speech falls back to clicks.
- **Reset Practice History** clears time, completion records and streaks across the library after user confirmation. Leave it alone during imports and updates. To recover a user-requested backup, close the app and save a separate copy of `practice.json` before restoring the selected snapshot from `Practice backups`. Restoring a snapshot rolls back newer changes.
