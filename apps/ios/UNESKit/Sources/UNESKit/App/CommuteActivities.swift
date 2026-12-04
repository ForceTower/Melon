import ComposableArchitecture

/// A Live Activity outlives the process that started it, so every launch
/// picks its push token and lifecycle back up.
public enum CommuteActivities {
    public static func resume() async {
        @Dependency(\.commuteActivity) var commuteActivity
        await commuteActivity.resume()
    }
}
