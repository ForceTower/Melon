import SwiftUI

extension View {
    func pageColumn(maxWidth: CGFloat = 460) -> some View {
        modifier(PageColumn(maxWidth: maxWidth))
    }
}

private struct PageColumn: ViewModifier {
    @Environment(\.pageLayout) private var layout
    @Environment(\.deviceFold) private var fold

    let maxWidth: CGFloat

    func body(content: Content) -> some View {
        let spine = fold?.spineX
        content
            .frame(maxWidth: layout == .spread ? spine ?? maxWidth : .infinity)
            .frame(maxWidth: .infinity, alignment: spine == nil ? .center : .leading)
    }
}
