import SwiftUI

private struct Entrance: ViewModifier {
    var delay: Double
    var duration: Double
    var offsetX: CGFloat = 0
    var offsetY: CGFloat = 0
    var scale: CGFloat = 1
    var overshoot: Double = 1

    @State private var shown = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content
            .opacity(shown ? 1 : 0)
            .offset(x: shown ? 0 : offsetX, y: shown ? 0 : offsetY)
            .scaleEffect(shown ? 1 : scale)
            .animation(
                reduceMotion ? nil : UNESMotion.ease(duration, overshoot: overshoot).delay(delay),
                value: shown
            )
            .onAppear { shown = true }
    }
}

extension View {
    func fadeUp(delay: Double = 0, duration: Double = 0.6) -> some View {
        modifier(Entrance(delay: delay, duration: duration, offsetY: 16))
    }

    func fadeIn(delay: Double = 0, duration: Double = 0.6) -> some View {
        modifier(Entrance(delay: delay, duration: duration))
    }

    func slideIn(delay: Double = 0, duration: Double = 0.55) -> some View {
        modifier(Entrance(delay: delay, duration: duration, offsetX: 28))
    }

    func scaleIn(delay: Double = 0, duration: Double = 0.55) -> some View {
        modifier(Entrance(delay: delay, duration: duration, offsetY: 12, scale: 0.98))
    }

    func popIn(
        delay: Double = 0,
        duration: Double = 0.6,
        from scale: CGFloat,
        offsetY: CGFloat = 0,
        overshoot: Double = 1.5
    ) -> some View {
        modifier(Entrance(delay: delay, duration: duration, offsetY: offsetY, scale: scale, overshoot: overshoot))
    }
}
