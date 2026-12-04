import CryptoKit
import Foundation

/// The legacy apps' recipe: a UUID minted on first launch and persisted,
/// exposed only as its MD5 hex digest.
public enum MachineIdentity {
    public static var id: String {
        let defaults = UserDefaults.standard
        let installationId = defaults.string(forKey: "installationId") ?? {
            let minted = UUID().uuidString
            defaults.set(minted, forKey: "installationId")
            return minted
        }()
        return Insecure.MD5.hash(data: Data(installationId.utf8))
            .map { String(format: "%02x", $0) }
            .joined()
    }
}
