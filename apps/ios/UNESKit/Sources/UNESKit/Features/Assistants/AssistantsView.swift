import ComposableArchitecture
import SwiftUI

struct AssistantsView: View {
    @Bindable var store: StoreOf<AssistantsFeature>

    var body: some View {
        ZStack(alignment: .top) {
            UNESColor.surface.ignoresSafeArea()
            ambientWash
            content
        }
        .navigationTitle(Text(.assistantsTitle))
        .largeNavigationBar()
        .task { await store.send(.task).finish() }
        .confirmationDialog($store.scope(state: \.confirmDisconnect, action: \.confirmDisconnect))
        .alert($store.scope(state: \.alert, action: \.alert))
        #if os(iOS)
        .sheet(isPresented: $store.isScannerPresented.sending(\.scannerPresentationChanged)) {
            scannerSheet
        }
        #endif
    }

    private var content: some View {
        ScrollView {
            VStack(spacing: 24) {
                if store.apps.isEmpty {
                    lead(.assistantsIntro)
                    exampleCard
                    addressCard
                    if canScan {
                        scanCard
                    }
                    stepsSection
                    controlSection
                    connectedSection
                } else {
                    lead(.assistantsConnectedCount(store.apps.count))
                    connectedSection
                    VStack(spacing: 0) {
                        MaterialsSectionHeader(.assistantsConnectAnotherSection)
                        VStack(spacing: 12) {
                            addressCard
                            if canScan {
                                scanCard
                            }
                        }
                    }
                    stepsSection
                    controlSection
                }
                Link(destination: AssistantsLinks.site) {
                    Text(.assistantsSiteLink)
                        .font(.system(size: 15, weight: .semibold))
                }
                .tint(UNESColor.accent)
            }
            .padding(EdgeInsets(top: 8, leading: 16, bottom: 24, trailing: 16))
        }
        .refreshable { await store.send(.refreshRequested).finish() }
    }

    private func lead(_ text: LocalizedStringResource) -> some View {
        Text(text)
            .font(.system(size: 15, weight: .medium))
            .tracking(-0.15)
            .lineSpacing(3)
            .foregroundStyle(UNESColor.ink3)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 4)
    }

    private func caption(_ text: LocalizedStringResource) -> some View {
        Text(text)
            .textCase(.uppercase)
            .font(.system(size: 11, weight: .bold))
            .tracking(0.66)
            .foregroundStyle(UNESColor.ink4)
    }

    // MARK: Example

    private var exampleCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            caption(.assistantsExampleLabel)
            Text(.assistantsExampleQuestion)
                .foregroundStyle(UNESColor.surface)
                .modifier(ExampleBubble(fill: UNESColor.ink, alignment: .trailing))
            Text(.assistantsExampleAnswer)
                .foregroundStyle(UNESColor.ink)
                .modifier(ExampleBubble(fill: UNESColor.surface3, alignment: .leading))
        }
        .padding(16)
        .materialsCard()
    }

    // MARK: Connector address

    private var addressCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            caption(.assistantsAddressLabel)
            Text(verbatim: AssistantsLinks.connectorAddress)
                .font(.system(size: 13, weight: .medium, design: .monospaced))
                .foregroundStyle(UNESColor.ink)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .textSelectionCompat()
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(12)
                .background(UNESColor.surface3, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            Button {
                store.send(.copyAddressTapped)
            } label: {
                Label {
                    Text(store.isAddressCopied ? .assistantsAddressCopied : .assistantsAddressCopy)
                } icon: {
                    Image(systemName: store.isAddressCopied ? "checkmark" : "doc.on.doc")
                }
                .font(.system(size: 16, weight: .semibold))
                // The accent turns amber in dark mode, where white would wash out.
                .foregroundStyle(UNESColor.surface)
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.large)
            .tint(UNESColor.accent)
            .sensoryFeedback(.success, trigger: store.isAddressCopied) { _, isCopied in isCopied }
        }
        .padding(16)
        .materialsCard()
    }

    // MARK: QR code

    private var canScan: Bool {
        #if os(iOS)
        store.offersScanner && QRCodeScannerView.isAvailable
        #else
        false
        #endif
    }

    private var scanCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            caption(.assistantsScanLabel)
            Text(.assistantsScanBody)
                .font(.system(size: 14.5, weight: .medium))
                .lineSpacing(2)
                .foregroundStyle(UNESColor.ink2)
                .frame(maxWidth: .infinity, alignment: .leading)
            Button {
                store.send(.scanTapped)
            } label: {
                Label {
                    Text(.assistantsScanButton)
                } icon: {
                    Image(systemName: "qrcode.viewfinder")
                }
                .font(.system(size: 16, weight: .semibold))
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.bordered)
            .controlSize(.large)
            .tint(UNESColor.accent)
        }
        .padding(16)
        .materialsCard()
    }

    #if os(iOS)
    private var scannerSheet: some View {
        NavigationStack {
            QRCodeScannerView { payload in
                store.send(.scanned(payload))
            }
            .ignoresSafeArea(edges: .bottom)
            .overlay(alignment: .bottom) {
                Text(store.isScanRejected ? .assistantsScanRejected : .assistantsScanHint)
                    .font(.system(size: 15, weight: .semibold))
                    .multilineTextAlignment(.center)
                    .foregroundStyle(.white)
                    .padding(EdgeInsets(top: 12, leading: 16, bottom: 12, trailing: 16))
                    .background(.black.opacity(0.6), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                    .padding(24)
                    .animation(.default, value: store.isScanRejected)
            }
            .navigationTitle(Text(.assistantsScanTitle))
            .inlineNavigationBar()
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button {
                        store.send(.scannerPresentationChanged(false))
                    } label: {
                        Text(.commonCancel)
                    }
                }
            }
        }
    }
    #endif

    // MARK: Step by step

    private var stepsSection: some View {
        VStack(spacing: 0) {
            MaterialsSectionHeader(.assistantsStepsSection)
            Picker(selection: $store.guide.sending(\.guideSelected)) {
                ForEach(AssistantGuide.allCases) { guide in
                    Text(guide.label).tag(guide)
                }
            } label: {
                Text(.assistantsGuidePicker)
            }
            .segmentedPickerCompat()
            .labelsHidden()
            .padding(.bottom, 12)

            VStack(spacing: 0) {
                ForEach(Array(store.guide.steps.enumerated()), id: \.offset) { index, step in
                    if index > 0 {
                        rowDivider
                    }
                    Label {
                        rowText(title: Text(step.title), body: Text(step.body))
                    } icon: {
                        Image(systemName: "\(index + 1).circle.fill")
                            .font(.system(size: 24))
                            .foregroundStyle(UNESColor.accent)
                    }
                    .labelStyle(AssistantsRowLabelStyle())
                    .padding(EdgeInsets(top: 14, leading: 16, bottom: 14, trailing: 16))
                }
            }
            .materialsCard()
        }
    }

    // MARK: Control

    private var controlSection: some View {
        VStack(spacing: 0) {
            MaterialsSectionHeader(.assistantsControlSection)
            VStack(spacing: 0) {
                controlRow(
                    icon: "eye",
                    tone: UNESColor.teal,
                    title: .assistantsControlReadOnlyTitle,
                    body: .assistantsControlReadOnlyBody
                )
                rowDivider
                controlRow(
                    icon: "lock",
                    tone: UNESColor.violet,
                    title: .assistantsControlPasswordTitle,
                    body: .assistantsControlPasswordBody
                )
            }
            .materialsCard()
        }
    }

    private func controlRow(
        icon: String,
        tone: Color,
        title: LocalizedStringResource,
        body: LocalizedStringResource
    ) -> some View {
        Label {
            rowText(title: Text(title), body: Text(body))
        } icon: {
            Image(systemName: icon)
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(.white)
                .frame(width: 34, height: 34)
                .background(tone, in: RoundedRectangle(cornerRadius: 11, style: .continuous))
        }
        .labelStyle(AssistantsRowLabelStyle())
        .padding(EdgeInsets(top: 14, leading: 16, bottom: 14, trailing: 16))
    }

    private func rowText(title: Text, body: Text) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            title
                .font(.system(size: 15, weight: .semibold))
                .tracking(-0.3)
                .foregroundStyle(UNESColor.ink)
            body
                .font(.system(size: 13.5, weight: .medium))
                .lineSpacing(2)
                .foregroundStyle(UNESColor.ink3)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var rowDivider: some View {
        Divider()
            .overlay(UNESColor.line)
            .padding(.leading, 16)
    }

    // MARK: Connected

    private var connectedSection: some View {
        VStack(spacing: 0) {
            MaterialsSectionHeader(.assistantsConnectedSection)
            if !store.apps.isEmpty {
                connectedList
            } else {
                connectionsStatus
                    .frame(maxWidth: .infinity)
                    .materialsCard()
            }
        }
    }

    @ViewBuilder
    private var connectionsStatus: some View {
        switch store.phase {
        case .loading:
            ProgressView()
                .padding(.vertical, 32)
        case .failed:
            VStack(spacing: 10) {
                Text(.assistantsLoadError)
                    .font(.system(size: 14.5, weight: .medium))
                    .foregroundStyle(UNESColor.ink3)
                    .multilineTextAlignment(.center)
                Button {
                    store.send(.retryTapped)
                } label: {
                    Text(.assistantsRetry)
                }
                .buttonStyle(.bordered)
                .tint(UNESColor.accent)
            }
            .padding(EdgeInsets(top: 22, leading: 20, bottom: 20, trailing: 20))
        case .loaded:
            VStack(spacing: 4) {
                Text(.assistantsEmptyTitle)
                    .font(.system(size: 15, weight: .semibold))
                    .tracking(-0.3)
                    .foregroundStyle(UNESColor.ink)
                Text(.assistantsEmptyBody)
                    .font(.system(size: 13.5, weight: .medium))
                    .lineSpacing(2)
                    .foregroundStyle(UNESColor.ink3)
            }
            .multilineTextAlignment(.center)
            .padding(EdgeInsets(top: 22, leading: 20, bottom: 22, trailing: 20))
        }
    }

    private var connectedList: some View {
        VStack(spacing: 10) {
            VStack(spacing: 0) {
                ForEach(Array(store.apps.enumerated()), id: \.element.id) { index, app in
                    if index > 0 {
                        rowDivider
                    }
                    connectedRow(app)
                }
            }
            .materialsCard()

            Text(.assistantsFootnote)
                .font(.system(size: 12.5, weight: .medium))
                .lineSpacing(2)
                .foregroundStyle(UNESColor.ink4)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 4)
        }
    }

    private func connectedRow(_ app: ConnectedApp) -> some View {
        HStack(spacing: 12) {
            UNESAvatar(
                name: app.name,
                size: 40,
                fontSize: 17,
                stops: [.init(color: UNESColor.violet, location: 0), .init(color: UNESColor.magenta, location: 1)]
            )
            VStack(alignment: .leading, spacing: 2) {
                Text(app.name)
                    .font(.system(size: 15, weight: .semibold))
                    .tracking(-0.3)
                    .foregroundStyle(UNESColor.ink)
                Text(AssistantsFormat.permissions(of: app))
                    .font(.system(size: 13.5, weight: .medium))
                    .foregroundStyle(UNESColor.ink3)
                Text(AssistantsFormat.detail(of: app, now: store.loadedAt))
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(UNESColor.ink4)
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            if store.disconnecting.contains(app.id) {
                ProgressView()
            } else {
                Button(role: .destructive) {
                    store.send(.disconnectTapped(app.id))
                } label: {
                    Text(.assistantsDisconnect)
                        .font(.system(size: 14.5, weight: .semibold))
                }
                .buttonStyle(.borderless)
            }
        }
        .padding(EdgeInsets(top: 13, leading: 16, bottom: 13, trailing: 16))
    }

    private var ambientWash: some View {
        MeshView(variant: .cool, intensity: 0.5)
            .frame(height: 300)
            .padding(.horizontal, -50)
            .mask {
                LinearGradient(
                    stops: [
                        .init(color: .white, location: 0),
                        .init(color: .clear, location: 0.92),
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )
            }
            .opacity(0.26)
            .offset(y: -80)
            .ignoresSafeArea()
    }
}

private struct ExampleBubble: ViewModifier {
    var fill: Color
    var alignment: Alignment

    func body(content: Content) -> some View {
        content
            .font(.system(size: 14.5, weight: .medium))
            .lineSpacing(2)
            .padding(EdgeInsets(top: 10, leading: 14, bottom: 10, trailing: 14))
            .background(fill, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .padding(alignment == .trailing ? .leading : .trailing, 28)
            .frame(maxWidth: .infinity, alignment: alignment)
    }
}

/// These rows run to several lines, so the icon sits with the first one.
private struct AssistantsRowLabelStyle: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(alignment: .top, spacing: 12) {
            configuration.icon
            configuration.title
        }
    }
}

#Preview {
    NavigationStack {
        AssistantsView(
            store: Store(initialState: AssistantsFeature.State()) {
                AssistantsFeature()
            }
        )
    }
}
