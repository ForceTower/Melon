import Foundation

private let log = Log.scoped("FeatureFlags")

/// Values land in UserDefaults so `@Shared(.appStorage(...))` readers update
/// reactively and the last-known value gates the next launch.
public enum FeatureFlags {
    public static let enrollmentEnabledKey = "flag_enable_enrollment"
    public static let certificateEnabledKey = "flag_enable_enrollment_certificate"
    public static let historyEnabledKey = "flag_enable_academic_history"
    public static let paradoxoEnabledKey = "flag_enable_paradoxo"
    public static let materialsEnabledKey = "flag_enable_materials"
    public static let libraryEnabledKey = "flag_enable_library"
    public static let campusEventEnabledKey = "flag_enable_campus_event"
    public static let evaluationRemindersEnabledKey = "flag_enable_evaluation_reminders"
    /// Which semester gets celebrated is auto-detected from the mirror
    /// (latest ended semester, inside its window), so this is flipped once
    /// and never per semester.
    public static let retrospectiveEnabledKey = "flag_enable_retrospective"
    public static let courseProgressEnabledKey = "flag_enable_course_progress"
    public static let commuteEnabledKey = "flag_enable_commute"
    /// Gates only the in-app scanner: a connect link opened by the camera always works.
    public static let qrConnectEnabledKey = "flag_enable_qr_connect"
    /// Empty means the portal isn't demanding a captcha right now.
    public static let documentCaptchaSiteKeyKey = "flag_document_captcha_site_key"
    /// Page origin the captcha widget renders under. Must be the portal login
    /// URL: the site key belongs to the portal and its domain allow-list is
    /// checked against this origin.
    public static let documentCaptchaBaseURLKey = "flag_document_captcha_base_url"

    public static func update(
        enrollmentEnabled: Bool,
        certificateEnabled: Bool,
        historyEnabled: Bool,
        paradoxoEnabled: Bool,
        materialsEnabled: Bool,
        libraryEnabled: Bool,
        campusEventEnabled: Bool,
        evaluationRemindersEnabled: Bool,
        retrospectiveEnabled: Bool,
        courseProgressEnabled: Bool,
        commuteEnabled: Bool,
        qrConnectEnabled: Bool,
        documentCaptchaSiteKey: String,
        documentCaptchaBaseURL: String
    ) {
        let defaults = UserDefaults.standard
        defaults.set(enrollmentEnabled, forKey: enrollmentEnabledKey)
        defaults.set(certificateEnabled, forKey: certificateEnabledKey)
        defaults.set(historyEnabled, forKey: historyEnabledKey)
        defaults.set(paradoxoEnabled, forKey: paradoxoEnabledKey)
        defaults.set(materialsEnabled, forKey: materialsEnabledKey)
        defaults.set(libraryEnabled, forKey: libraryEnabledKey)
        defaults.set(campusEventEnabled, forKey: campusEventEnabledKey)
        defaults.set(evaluationRemindersEnabled, forKey: evaluationRemindersEnabledKey)
        defaults.set(retrospectiveEnabled, forKey: retrospectiveEnabledKey)
        defaults.set(courseProgressEnabled, forKey: courseProgressEnabledKey)
        defaults.set(commuteEnabled, forKey: commuteEnabledKey)
        defaults.set(qrConnectEnabled, forKey: qrConnectEnabledKey)
        defaults.set(documentCaptchaSiteKey, forKey: documentCaptchaSiteKeyKey)
        defaults.set(documentCaptchaBaseURL, forKey: documentCaptchaBaseURLKey)
        log.info("""
        feature flags updated enrollment=\(enrollmentEnabled) \
        certificate=\(certificateEnabled) history=\(historyEnabled) \
        paradoxo=\(paradoxoEnabled) materials=\(materialsEnabled) \
        library=\(libraryEnabled) \
        campusEvent=\(campusEventEnabled) \
        evaluationReminders=\(evaluationRemindersEnabled) \
        retrospective=\(retrospectiveEnabled) \
        courseProgress=\(courseProgressEnabled) \
        commute=\(commuteEnabled) \
        qrConnect=\(qrConnectEnabled) \
        captcha=\(!documentCaptchaSiteKey.isEmpty)
        """)
    }
}
