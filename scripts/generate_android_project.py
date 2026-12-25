#!/usr/bin/env python3
import os
import shutil
import zipfile

BASE = '/tmp/MehfilLife-Android'

if os.path.exists(BASE):
    shutil.rmtree(BASE)

os.makedirs(os.path.join(BASE, '.github', 'workflows'), exist_ok=True)
os.makedirs(os.path.join(BASE, 'app', 'src', 'main', 'java', 'com', 'mehfillife', 'app'), exist_ok=True)
os.makedirs(os.path.join(BASE, 'app', 'src', 'main', 'res', 'values'), exist_ok=True)
os.makedirs(os.path.join(BASE, 'signing'), exist_ok=True)
os.makedirs(os.path.join(BASE, 'gradle', 'wrapper'), exist_ok=True)

# settings.gradle.kts
with open(os.path.join(BASE, 'settings.gradle.kts'), 'w') as f:
    f.write('''pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "MehfilLife"
include(":app")
''')

# root build.gradle.kts
with open(os.path.join(BASE, 'build.gradle.kts'), 'w') as f:
    f.write('''plugins {
    id("com.android.application") version "8.4.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
''')

# gradle.properties
with open(os.path.join(BASE, 'gradle.properties'), 'w') as f:
    f.write('''org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
''')

# gradle/wrapper/gradle-wrapper.properties
with open(os.path.join(BASE, 'gradle', 'wrapper', 'gradle-wrapper.properties'), 'w') as f:
    f.write('''distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.7-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
''')

# app/build.gradle.kts
with open(os.path.join(BASE, 'app', 'build.gradle.kts'), 'w') as f:
    f.write('''plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.mehfillife.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.mehfillife.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 5
        versionName = "1.4"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        manifestPlaceholders["appAuthRedirectScheme"] = "mehfillife"
    }

    signingConfigs {
        create("release") {
            storeFile = file("../signing/mehfil-life-release.p12")
            storePassword = "mehfil123"
            keyAlias = "mehfil"
            keyPassword = "mehfil123"
            storeType = "PKCS12"
            enableV1Signing = true
            enableV2Signing = true
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("release")
        }
        debug {
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
''')

# app/proguard-rules.pro
with open(os.path.join(BASE, 'app', 'proguard-rules.pro'), 'w') as f:
    f.write('''# Proguard rules for Mehfil Life
-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
''')

# AndroidManifest.xml
with open(os.path.join(BASE, 'app', 'src', 'main', 'AndroidManifest.xml'), 'w') as f:
    f.write('''<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools"
    package="com.mehfillife.app">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <queries>
        <intent>
            <action android:name="android.support.customtabs.action.CustomTabsService" />
        </intent>
        <package android:name="com.android.chrome" />
    </queries>

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher"
        android:supportsRtl="true"
        android:theme="@style/Theme.MehfilLife"
        android:hardwareAccelerated="true"
        android:usesCleartextTraffic="true">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:screenOrientation="portrait"
            android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout"
            android:windowSoftInputMode="adjustResize">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>

            <!-- Deep link filter for Chrome Custom Tab OAuth return -->
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="mehfillife" />
            </intent-filter>

            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data
                    android:scheme="https"
                    android:host="mehfil-life.ai.studio"
                    android:pathPrefix="/auth-callback" />
            </intent-filter>
        </activity>

    </application>
</manifest>
''')

# MainActivity.kt
with open(os.path.join(BASE, 'app', 'src', 'main', 'java', 'com', 'mehfillife', 'app', 'MainActivity.kt'), 'w') as f:
    f.write('''package com.mehfillife.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.view.View
import android.webkit.*
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == RESULT_OK) {
            val intentData = result.data
            val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, intentData)
            fileUploadCallback?.onReceiveValue(uris)
        } else {
            fileUploadCallback?.onReceiveValue(null)
        }
        fileUploadCallback = null
    }

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { _ -> }

    companion object {
        const val BASE_URL = "https://mehfil-life.ai.studio/?apk=1"
        const val AUTH_SCHEME = "mehfillife"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
        )

        webView = WebView(this)
        setContentView(webView)

        checkAndRequestPermissions()
        setupWebView()

        handleIncomingIntent(intent)

        if (savedInstanceState == null) {
            webView.loadUrl(BASE_URL)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent)
    }

    private fun handleIncomingIntent(intent: Intent?) {
        val uri = intent?.data ?: return
        if (uri.scheme == AUTH_SCHEME) {
            val callbackUrl = uri.toString().replace("$AUTH_SCHEME://", "https://mehfil-life.ai.studio/")
            webView.loadUrl(callbackUrl)
        } else if (uri.host == "mehfil-life.ai.studio" && uri.path?.startsWith("/auth-callback") == true) {
            webView.loadUrl(uri.toString())
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = true
        settings.allowContentAccess = true
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.setSupportMultipleWindows(true)
        settings.cacheMode = WebSettings.LOAD_DEFAULT

        val originalAgent = settings.userAgentString
        settings.userAgentString = "$originalAgent MehfilLifeApp/1.4"

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true)
        }

        webView.addJavascriptInterface(AndroidJsBridge(), "AndroidBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                return processUrl(url)
            }

            @Deprecated("Deprecated in Java")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                if (url == null) return false
                return processUrl(url)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest?) {
                request?.let {
                    val resources = it.resources
                    it.grant(resources)
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileUploadCallback?.onReceiveValue(null)
                fileUploadCallback = filePathCallback

                val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                    type = "image/*"
                    addCategory(Intent.CATEGORY_OPENABLE)
                }
                try {
                    fileChooserLauncher.launch(intent)
                } catch (e: Exception) {
                    fileUploadCallback = null
                    return false
                }
                return true
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val hrefMessage = view?.handler?.obtainMessage()
                view?.requestFocusNodeHref(hrefMessage)
                val url = hrefMessage?.data?.getString("url")
                if (!url.isNullOrEmpty()) {
                    if (isGoogleAuthUrl(url)) {
                        openInCustomTab(url)
                        return false
                    }
                }
                return false
            }
        }
    }

    private fun processUrl(url: String): Boolean {
        if (isGoogleAuthUrl(url)) {
            openInCustomTab(url)
            return true
        }

        if (url.startsWith("$AUTH_SCHEME://")) {
            val target = url.replace("$AUTH_SCHEME://", "https://mehfil-life.ai.studio/")
            webView.loadUrl(target)
            return true
        }

        if (url.startsWith("tel:") || url.startsWith("mailto:") || url.startsWith("whatsapp:") || url.startsWith("intent:")) {
            try {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                startActivity(intent)
                return true
            } catch (e: ActivityNotFoundException) {
                Toast.makeText(this, "App not installed", Toast.LENGTH_SHORT).show()
                return true
            }
        }

        return false
    }

    private fun isGoogleAuthUrl(url: String): Boolean {
        return url.contains("accounts.google.com") ||
               url.contains("firebaseapp.com/__/auth/handler") ||
               url.contains("apis.google.com")
    }

    private fun openInCustomTab(url: String) {
        try {
            val customTabsIntent = CustomTabsIntent.Builder()
                .setShowTitle(true)
                .build()
            customTabsIntent.launchUrl(this, Uri.parse(url))
        } catch (e: Exception) {
            val browserIntent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
            startActivity(browserIntent)
        }
    }

    private fun checkAndRequestPermissions() {
        val permissions = mutableListOf<String>()
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            permissions.add(Manifest.permission.RECORD_AUDIO)
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            permissions.add(Manifest.permission.CAMERA)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                permissions.add(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
        if (permissions.isNotEmpty()) {
            permissionLauncher.launch(permissions.toTypedArray())
        }
    }

    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    inner class AndroidJsBridge {
        @JavascriptInterface
        fun openInChrome(url: String) {
            runOnUiThread {
                openInCustomTab(url)
            }
        }

        @JavascriptInterface
        fun isNativeWrapper(): Boolean = true

        @JavascriptInterface
        fun getNativeVersion(): String = "1.4"
    }
}
''')

# strings.xml, colors.xml, themes.xml
with open(os.path.join(BASE, 'app', 'src', 'main', 'res', 'values', 'strings.xml'), 'w') as f:
    f.write('<resources><string name="app_name">Mehfil Life</string></resources>\n')

with open(os.path.join(BASE, 'app', 'src', 'main', 'res', 'values', 'colors.xml'), 'w') as f:
    f.write('''<resources>
    <color name="primary">#0f766e</color>
    <color name="primary_dark">#06433e</color>
    <color name="accent">#fbbf24</color>
    <color name="background">#032624</color>
</resources>
''')

with open(os.path.join(BASE, 'app', 'src', 'main', 'res', 'values', 'themes.xml'), 'w') as f:
    f.write('''<resources>
    <style name="Theme.MehfilLife" parent="Theme.MaterialComponents.DayNight.NoActionBar">
        <item name="colorPrimary">@color/primary</item>
        <item name="colorPrimaryVariant">@color/primary_dark</item>
        <item name="colorOnPrimary">#ffffff</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">#032624</item>
    </style>
</resources>
''')

# Copy signing files
shutil.copy('signing/mehfil-life-release.p12', os.path.join(BASE, 'signing', 'mehfil-life-release.p12'))
shutil.copy('signing/mehfil-life-release.key.pem', os.path.join(BASE, 'signing', 'mehfil-life-release.key.pem'))
shutil.copy('signing/mehfil-life-release.cert.pem', os.path.join(BASE, 'signing', 'mehfil-life-release.cert.pem'))

# Extract mipmap icons from base-mehfil-template.apk
with zipfile.ZipFile('signing/base-mehfil-template.apk', 'r') as z:
    for name in z.namelist():
        if name.startswith('res/mipmap-'):
            dest = os.path.join(BASE, 'app', 'src', 'main', name)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, 'wb') as f:
                f.write(z.read(name))

# .github/workflows/build-apk.yml
with open(os.path.join(BASE, '.github', 'workflows', 'build-apk.yml'), 'w') as f:
    f.write('''name: Build Signed Android APK

on:
  push:
    branches: [ "main", "master" ]
    tags: [ "v*" ]
  workflow_dispatch:

jobs:
  build:
    name: Build & Sign APK
    runs-on: ubuntu-latest

    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
          cache: 'gradle'

      - name: Grant Execute Permission for Gradlew
        run: chmod +x gradlew

      - name: Build Signed Release APK
        run: ./gradlew assembleRelease --stacktrace

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: Mehfil-Life-Release
          path: app/build/outputs/apk/release/*.apk
          retention-days: 30

      - name: Create Release (On Tag)
        if: startsWith(github.ref, 'refs/tags/')
        uses: softprops/action-gh-release@v2
        with:
          files: app/build/outputs/apk/release/*.apk
          draft: false
          prerelease: false
          generate_release_notes: true
''')

# gradlew & gradlew.bat
with open(os.path.join(BASE, 'gradlew'), 'w') as f:
    f.write('''#!/bin/sh
set -e
APP_HOME="$(cd "$(dirname "$0")" && pwd)"
CLASSPATH="$APP_HOME/gradle/wrapper/gradle-wrapper.jar"

if [ ! -f "$CLASSPATH" ]; then
    echo "Downloading gradle-wrapper.jar..."
    mkdir -p "$APP_HOME/gradle/wrapper"
    curl -sL -o "$CLASSPATH" https://raw.githubusercontent.com/gradle/gradle/v8.7.0/gradle/wrapper/gradle-wrapper.jar || true
fi

if command -v gradle >/dev/null 2>&1; then
    exec gradle "$@"
fi

exec java -Xmx2048m -Dfile.encoding=UTF-8 -jar "$CLASSPATH" "$@"
''')
os.chmod(os.path.join(BASE, 'gradlew'), 0o755)

with open(os.path.join(BASE, 'gradlew.bat'), 'w') as f:
    f.write('''@rem Gradle wrapper for Windows
@if "%DEBUG%" == "" @echo off
set DIRNAME=%~dp0
if "%DIRNAME%" == "" set DIRNAME=.
gradle %*
''')

# README.md
with open(os.path.join(BASE, 'README.md'), 'w') as f:
    f.write('''# Mehfil Life — Native Android App (GitHub CI Ready)

Yeh Mehfil Life ka complete native Android WebView + Chrome Custom Tabs project hai. Ismein Google Sign-In ko WebView ke bajaye phone ke real **Chrome Custom Tabs** mein redirect karne ka logic shamil hai taake phone ke Google Accounts ka picker saamne aaye.

## Key Configuration
- **Package Name:** `com.mehfillife.app`
- **Current Version:** `1.4` (versionCode: `5`)
- **Website URL:** `https://mehfil-life.ai.studio/?apk=1`
- **Deep Link Scheme:** `mehfillife://`
- **Signing Keystore:** `signing/mehfil-life-release.p12`
  - Store Password: `mehfil123`
  - Key Alias: `mehfil`
  - Key Password: `mehfil123`

## How to Build on GitHub (GitHub Actions)
1. Is poore folder ki files apne GitHub repository mein push karein.
2. Repository ke **Actions** tab par jayein.
3. "Build Signed Android APK" workflow automatic chal parega (ya manually `Run workflow` dabayein).
4. Build mukammal hone par **Artifacts** section se `Mehfil-Life-Release` download kar lein.

## How to Build in Android Studio
1. Android Studio open karein aur `Open an Existing Project` par click karke yeh folder select karein.
2. `Build > Generate Signed Bundle / APK` par jayein ya terminal mein run karein:
   ```bash
   ./gradlew assembleRelease
   ```
3. Signed APK `app/build/outputs/apk/release/app-release.apk` mein tayyar milegi.
''')

# Pack into ZIP file
out_zip = '/app/applet/public/MehfilLife-Android-Project.zip'
with zipfile.ZipFile(out_zip, 'w', zipfile.ZIP_DEFLATED) as zout:
    for root, dirs, files in os.walk(BASE):
        for f in files:
            full_path = os.path.join(root, f)
            arcname = os.path.relpath(full_path, BASE)
            zout.write(full_path, arcname)

# Also copy signing files directly to public/ so user can download individually via direct link
shutil.copy('signing/mehfil-life-release.p12', '/app/applet/public/mehfil-life-release.p12')
shutil.copy('signing/mehfil-life-release.key.pem', '/app/applet/public/mehfil-life-release.key.pem')
shutil.copy('signing/mehfil-life-release.cert.pem', '/app/applet/public/mehfil-life-release.cert.pem')

print('Project created and zipped successfully:', os.path.getsize(out_zip), 'bytes')
