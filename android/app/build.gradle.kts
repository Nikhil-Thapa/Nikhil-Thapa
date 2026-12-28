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
val npmCommand = if (System.getProperty("os.name").lowercase().contains("windows")) "npm.cmd" else "npm"

fun npmAvailable(): Boolean {
    return try {
        val process = ProcessBuilder(npmCommand, "--version")
            .directory(webRoot)
            .redirectErrorStream(true)
            .start()
        process.waitFor() == 0
    } catch (_: Exception) {
        false
    }
}

val installWeb by tasks.registering(Exec::class) {
    workingDir = webRoot
    commandLine(npmCommand, "install")
    onlyIf { npmAvailable() && !webRoot.resolve("node_modules").exists() }
}

val buildWeb by tasks.registering {
    dependsOn(installWeb)
    doLast {
        if (npmAvailable()) {
            exec {
                workingDir = webRoot
                commandLine(npmCommand, "run", "build")
            }
        } else if (!distDir.resolve("index.html").exists()) {
            throw GradleException(
                "Build the web app first: in the project folder run npm install && npm run build, then build the Android app again."
            )
        }
    }
}

val copyWebAssets by tasks.registering(Sync::class) {
    dependsOn(buildWeb)
    from(distDir)
    into(layout.projectDirectory.dir("src/main/assets/www"))
}

tasks.named("preBuild") {
    dependsOn(copyWebAssets)
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
