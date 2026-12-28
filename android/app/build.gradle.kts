plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.nikhilthapa.cantonesehelper"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.nikhilthapa.cantonesehelper"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debug")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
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

val webRoot = rootProject.projectDir.parentFile
val distDir = webRoot.resolve("dist")
val bundledWeb = layout.projectDirectory.dir("src/main/assets/www")

val copyWebAssets by tasks.registering {
    doLast {
        if (distDir.resolve("index.html").exists()) {
            copy {
                from(distDir)
                into(bundledWeb)
            }
        } else if (!bundledWeb.file("index.html").asFile.exists()) {
            throw GradleException(
                "The helper files are missing from android/app/src/main/assets/www."
            )
        }
    }
}

tasks.named("preBuild") {
    dependsOn(copyWebAssets)
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
