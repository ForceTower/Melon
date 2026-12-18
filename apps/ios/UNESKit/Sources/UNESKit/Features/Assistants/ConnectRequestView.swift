import ComposableArchitecture
import SwiftUI

struct ConnectRequestView: View {
    @Bindable var store: StoreOf<ConnectRequestFeature>

    var body: some View {
        ZStack {
            UNESColor.surface.ignoresSafeArea()
            content
        }
        .navigationTitle(Text(.connectRequestTitle))
        .inlineNavigationBar()
        .task { await store.send(.task).finish() }
        .alert($store.scope(state: \.alert, action: \.alert))
        .sensoryFeedback(.success, trigger: store.phase) { _, phase in
            if case .approved = phase { true } else { false }
        }
    }

    @ViewBuilder
    private var content: some View {
        switch store.phase {
        case .loading:
            ProgressView()
        case let .ready(request):
            ready(request)
        case .approved:
            outcome(
                icon: "checkmark.circle.fill",
                tone: UNESColor.successGreen,
                title: .connectRequestApprovedTitle,
                body: .connectRequestApprovedBody
            )
        case .denied:
            outcome(
                icon: "xmark.circle.fill",
                tone: UNESColor.ink3,
                title: .connectRequestDeniedTitle,
                body: .connectRequestDeniedBody
            )
        case .expired:
            outcome(
                icon: "clock.badge.xmark",
                tone: UNESColor.caution,
                title: .connectRequestExpiredTitle,
                body: .connectRequestExpiredBody
            )
        case .claimedByAnother:
            outcome(
                icon: "person.crop.circle.badge.exclamationmark",
                tone: UNESColor.caution,
                title: .connectRequestClaimedTitle,
                body: .connectRequestClaimedBody
            )
        case .rateLimited:
            outcome(
                icon: "hourglass",
                tone: UNESColor.caution,
                title: .connectRequestRateLimitedTitle,
                body: .connectRequestRateLimitedBody
            )
        case .failed:
            outcome(
                icon: "wifi.exclamationmark",
                tone: UNESColor.ink3,
                title: .connectRequestFailedTitle,
                body: .connectRequestFailedBody,
                canRetry: true
            )
        }
    }

    // MARK: Ready

    private func ready(_ request: ConnectRequest) -> some View {
        ScrollView {
            VStack(spacing: 24) {
                clientCard(request)
                warning
                VStack(spacing: 0) {
                    MaterialsSectionHeader(.connectRequestPermissionsSection)
                    permissions(request)
                }
                actions
            }
            .padding(EdgeInsets(top: 12, leading: 16, bottom: 24, trailing: 16))
        }
    }

    private func clientCard(_ request: ConnectRequest) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 14) {
                UNESAvatar(
                    name: request.clientName,
                    size: 48,
                    fontSize: 20,
                    stops: [.init(color: UNESColor.violet, location: 0), .init(color: UNESColor.magenta, location: 1)]
                )
                VStack(alignment: .leading, spacing: 3) {
                    Text(verbatim: request.redirectHost)
                        .font(.system(size: 22, weight: .bold))
                        .tracking(-0.5)
                        .foregroundStyle(UNESColor.ink)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                    Text(.connectRequestPresentsAs(request.clientName))
                        .font(.system(size: 13.5, weight: .medium))
                        .foregroundStyle(UNESColor.ink3)
                        .lineLimit(2)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(16)

            if let origin = request.origin {
                Divider()
                    .overlay(UNESColor.line)
                    .padding(.leading, 16)
                VStack(alignment: .leading, spacing: 4) {
                    Text(.connectRequestOriginLabel)
                        .textCase(.uppercase)
                        .font(.system(size: 11, weight: .bold))
                        .tracking(0.66)
                        .foregroundStyle(UNESColor.ink4)
                    Text(verbatim: origin)
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(UNESColor.ink)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(EdgeInsets(top: 12, leading: 16, bottom: 14, trailing: 16))
            }
        }
        .materialsCard()
    }

    private var warning: some View {
        Label {
            Text(.connectRequestWarning)
                .font(.system(size: 14, weight: .medium))
                .lineSpacing(2)
                .foregroundStyle(UNESColor.ink)
                .frame(maxWidth: .infinity, alignment: .leading)
        } icon: {
            Image(systemName: "exclamationmark.shield.fill")
                .font(.system(size: 18, weight: .semibold))
                .foregroundStyle(UNESColor.caution)
        }
        .labelStyle(ConnectRowLabelStyle())
        .padding(14)
        .background(UNESColor.caution.opacity(0.12), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private func permissions(_ request: ConnectRequest) -> some View {
        VStack(spacing: 0) {
            HStack(alignment: .top, spacing: 12) {
                rowText(title: .connectRequestReadTitle, body: .connectRequestReadBody)
                Image(systemName: "checkmark")
                    .font(.system(size: 15, weight: .bold))
                    .foregroundStyle(UNESColor.accent)
                    .accessibilityHidden(true)
            }
            .padding(EdgeInsets(top: 14, leading: 16, bottom: 14, trailing: 16))
            .accessibilityElement(children: .combine)

            ForEach(request.offeredScopes, id: \.self) { scope in
                Divider()
                    .overlay(UNESColor.line)
                    .padding(.leading, 16)
                Toggle(isOn: Binding(
                    get: { store.granted.contains(scope) },
                    set: { store.send(.scopeToggled(scope, isOn: $0)) }
                )) {
                    rowText(title: scope.title, body: scope.detail)
                }
                .tint(UNESColor.accent)
                .disabled(store.submission != nil)
                .padding(EdgeInsets(top: 14, leading: 16, bottom: 14, trailing: 16))
            }
        }
        .materialsCard()
    }

    private var actions: some View {
        VStack(spacing: 10) {
            Button {
                store.send(.approveTapped)
            } label: {
                ZStack {
                    Text(.connectRequestApprove)
                        .opacity(store.submission == .approving ? 0 : 1)
                    if store.submission == .approving {
                        ProgressView()
                            .tint(UNESColor.surface)
                    }
                }
                .font(.system(size: 16, weight: .semibold))
                // The accent turns amber in dark mode, where white would wash out.
                .foregroundStyle(UNESColor.surface)
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.large)
            .tint(UNESColor.accent)

            Button {
                store.send(.denyTapped)
            } label: {
                ZStack {
                    Text(.connectRequestDeny)
                        .opacity(store.submission == .denying ? 0 : 1)
                    if store.submission == .denying {
                        ProgressView()
                    }
                }
                .font(.system(size: 16, weight: .semibold))
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.bordered)
            .controlSize(.large)
            .tint(UNESColor.ink3)
        }
        .disabled(store.submission != nil)
    }

    private func rowText(title: LocalizedStringResource, body: LocalizedStringResource) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(title)
                .font(.system(size: 15, weight: .semibold))
                .tracking(-0.3)
                .foregroundStyle(UNESColor.ink)
            Text(body)
                .font(.system(size: 13.5, weight: .medium))
                .lineSpacing(2)
                .foregroundStyle(UNESColor.ink3)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    // MARK: Outcomes

    private func outcome(
        icon: String,
        tone: Color,
        title: LocalizedStringResource,
        body: LocalizedStringResource,
        canRetry: Bool = false
    ) -> some View {
        ScrollView {
            VStack(spacing: 14) {
                Image(systemName: icon)
                    .font(.system(size: 48, weight: .semibold))
                    .foregroundStyle(tone)
                    .accessibilityHidden(true)
                    .padding(.bottom, 4)
                Text(title)
                    .font(.system(size: 22, weight: .bold))
                    .tracking(-0.5)
                    .foregroundStyle(UNESColor.ink)
                Text(body)
                    .font(.system(size: 15, weight: .medium))
                    .lineSpacing(3)
                    .foregroundStyle(UNESColor.ink3)
                VStack(spacing: 10) {
                    if canRetry {
                        Button {
                            store.send(.retryTapped)
                        } label: {
                            Text(.connectRequestRetry)
                                .font(.system(size: 16, weight: .semibold))
                                .foregroundStyle(UNESColor.surface)
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.borderedProminent)
                        .tint(UNESColor.accent)
                    }
                    Button {
                        store.send(.doneTapped)
                    } label: {
                        Text(.commonDone)
                            .font(.system(size: 16, weight: .semibold))
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)
                    .tint(canRetry ? UNESColor.ink3 : UNESColor.accent)
                }
                .controlSize(.large)
                .padding(.top, 10)
            }
            .multilineTextAlignment(.center)
            .frame(maxWidth: 420)
            .frame(maxWidth: .infinity)
            .padding(EdgeInsets(top: 56, leading: 24, bottom: 24, trailing: 24))
        }
    }
}

extension ConnectScope {
    var title: LocalizedStringResource {
        switch self {
        case .materials: .connectRequestScopeMaterialsTitle
        case .profile: .connectRequestScopeProfileTitle
        case .personal: .connectRequestScopePersonalTitle
        }
    }

    var detail: LocalizedStringResource {
        switch self {
        case .materials: .connectRequestScopeMaterialsBody
        case .profile: .connectRequestScopeProfileBody
        case .personal: .connectRequestScopePersonalBody
        }
    }
}

/// The warning runs to several lines, so the icon sits with the first one.
private struct ConnectRowLabelStyle: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(alignment: .top, spacing: 10) {
            configuration.icon
            configuration.title
        }
    }
}

#Preview {
    NavigationStack {
        ConnectRequestView(
            store: Store(initialState: ConnectRequestFeature.State(code: "synthetic-preview-code-0001")) {
                ConnectRequestFeature()
            }
        )
    }
}
