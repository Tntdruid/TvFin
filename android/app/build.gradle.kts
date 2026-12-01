plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The web app in ../app is used as it is (no copy): it becomes the APK's assets.
// The version comes from app/config.xml, so Tizen and Android always have the same version.
val webApp = rootProject.file("../app")
val appVersion = Regex("""<widget[^>]*\sversion="([0-9]+)\.([0-9]+)\.([0-9]+)"""")
    .find(File(webApp, "config.xml").readText())!!.groupValues

android {
    namespace = "io.github.tntdruid.tvfin"
    compileSdk = 35

    defaultConfig {
        applicationId = "io.github.tntdruid.tvfin"
        minSdk = 24
        targetSdk = 35
        versionName = "${appVersion[1]}.${appVersion[2]}.${appVersion[3]}"
        versionCode = appVersion[1].toInt() * 10000 + appVersion[2].toInt() * 100 + appVersion[3].toInt()
    }

    sourceSets["main"].assets.srcDirs(webApp)

    buildTypes {
        release {
            isMinifyEnabled = false
            // Sideloaded only: signed with this PC's debug key, so updates install over the old version
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    val media3 = "1.5.1"
    implementation("androidx.media3:media3-exoplayer:$media3")
    implementation("androidx.media3:media3-exoplayer-hls:$media3")
    implementation("androidx.media3:media3-ui:$media3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.activity:activity-ktx:1.9.3")
}
