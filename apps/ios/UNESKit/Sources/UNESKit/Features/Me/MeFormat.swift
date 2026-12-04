import Foundation

enum MeFormat {
    /// "versão 1.2 · build 34"
    static var versionHint: String {
        .localized(.meAboutVersionHint(marketingVersion, buildNumber))
    }

    /// Brand + version, identical across locales.
    static var versionLabel: String {
        "UNES v\(marketingVersion)"
    }

    /// "UNES v1.2 · build 34"
    static var versionBuildLabel: String {
        .localized(.meAboutVersionBuild(versionLabel, buildNumber))
    }

    private static var marketingVersion: String {
        Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "dev"
    }

    private static var buildNumber: String {
        Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "0"
    }
}
