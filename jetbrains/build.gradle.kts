import org.jetbrains.intellij.platform.gradle.TestFrameworkType

plugins {
    java
    id("org.jetbrains.intellij.platform") version "2.20.1"
}

group = "com.lynjsx"
version = Regex("\"version\": \"([^\"]+)\"").find(file("../package.json").readText())!!.groupValues[1]

repositories {
    mavenCentral()
    intellijPlatform { defaultRepositories() }
}

dependencies {
    intellijPlatform {
        intellijIdea("2025.3.1")
        bundledPlugin("org.jetbrains.plugins.textmate")
        plugin("com.redhat.devtools.lsp4ij", "0.31.0")
        testFramework(TestFrameworkType.Platform)
        pluginVerifier()
    }
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.opentest4j:opentest4j:1.3.0")
}

tasks.withType<JavaCompile> { options.release = 21; options.encoding = "UTF-8" }

intellijPlatform {
    buildSearchableOptions = false
    pluginConfiguration {
        ideaVersion { sinceBuild = "253"; untilBuild = provider { null } }
        changeNotes = "<p>A second file extension for every language, such as .lphp beside .lyn and .lpy beside .lynpy.</p>"
    }
    // The token and the keys come from the environment, and are only needed to publish
    publishing { token = providers.environmentVariable("JETBRAINS_TOKEN") }
    signing {
        certificateChain = providers.environmentVariable("CERTIFICATE_CHAIN")
        privateKey = providers.environmentVariable("PRIVATE_KEY")
        password = providers.environmentVariable("PRIVATE_KEY_PASSWORD")
    }
    pluginVerification { ides { recommended() } }
}
