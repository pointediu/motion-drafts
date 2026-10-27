import SwiftUI

/// iOS 17+. The second profile-header draft uses a shared scroll progress.
/// Grid, pixel heart and cross fade before the foreground blocks scale away.
struct AlternateProfileHeaderTransition: View {
    var onBack: () -> Void = {}

    @State private var scrollOffset: CGFloat = 0

    var body: some View {
        GeometryReader { geometry in
            let unit = geometry.size.width / 393
            let progress = min(max(scrollOffset / (213 * unit), 0), 1)

            ZStack(alignment: .topLeading) {
                Color.white
                backgroundDecorations(unit: unit)

                ScrollView(.vertical) {
                    VStack(spacing: 0) {
                        GeometryReader { anchor in
                            Color.clear.preference(
                                key: AlternateProfileScrollOffsetKey.self,
                                value: -anchor.frame(in: .named("profileScroll")).minY
                            )
                        }
                        .frame(height: 1)

                        Color.clear.frame(height: 340 * unit - 1)
                        AlternatePhotoGallery(unit: unit)
                            .frame(width: 393 * unit, height: 980 * unit)
                    }
                }
                .coordinateSpace(name: "profileScroll")
                .scrollIndicators(.hidden)
                .scrollTargetBehavior(AlternateHeaderSnapBehavior(distance: 213 * unit))
                .onPreferenceChange(AlternateProfileScrollOffsetKey.self) { scrollOffset = max(0, $0) }

                Color.white
                    .frame(width: 393 * unit, height: 127 * unit)
                    .position(x: 196.5 * unit, y: 63.5 * unit)
                    .opacity(alternatePhase(progress, start: 0.55, end: 0.80))
                    .allowsHitTesting(false)

                Image("GridLines")
                    .resizable()
                    .frame(width: 393 * unit, height: 340 * unit)
                    .position(x: 196.5 * unit, y: 170 * unit)
                    .opacity(1 - alternatePhase(progress, start: 0.03, end: 0.30))
                    .allowsHitTesting(false)

                ZStack(alignment: .topLeading) {
                    Image("AlternateHeart")
                        .resizable()
                        .frame(width: 108.846 * unit, height: 98.9506 * unit)
                        .position(x: 45.423 * unit, y: 107.4753 * unit)
                    Image("AlternateCross")
                        .resizable()
                        .frame(width: 91.8827 * unit, height: 116.385 * unit)
                        .position(x: 329.94135 * unit, y: 296.1925 * unit)
                }
                .frame(width: 393 * unit, height: 340 * unit)
                .clipped()
                .opacity(1 - alternatePhase(progress, start: 0.03, end: 0.30))
                .allowsHitTesting(false)

                ForEach(AlternateProfileColorBlock.all) { block in
                    let phaseValue = alternatePhase(progress, start: 0.25, end: 0.80)
                    Rectangle()
                        .fill(block.color)
                        .overlay {
                            if let title = block.title {
                                Text(title)
                                    .font(.system(size: (block.id == "pink" ? 24 : 16) * unit))
                                    .foregroundStyle(.black)
                                    .frame(
                                        width: block.width * unit,
                                        height: block.height * unit,
                                        alignment: block.id == "pink" ? .trailing : .center
                                    )
                            }
                        }
                        .frame(width: block.width * unit, height: block.height * unit)
                        .scaleEffect(alternateCenterScale(phaseValue), anchor: .center)
                        .opacity(1 - alternatePhase(phaseValue, start: 0.78, end: 1))
                        .position(
                            x: (block.x + block.width / 2) * unit,
                            y: (block.y + block.height / 2 - block.rise * progress) * unit
                        )
                        .allowsHitTesting(false)
                }

                Image("Avatar")
                    .resizable()
                    .scaledToFill()
                    .frame(width: (80 - 38 * progress) * unit, height: (80 - 38 * progress) * unit)
                    .clipShape(Circle())
                    .position(
                        x: (285 + 50 * progress + (80 - 38 * progress) / 2) * unit,
                        y: (117 - 57 * progress + (80 - 38 * progress) / 2) * unit
                    )
                    .allowsHitTesting(false)

                Text("波比波：）")
                    .font(.system(size: 14 * unit))
                    .foregroundStyle(.black)
                    .frame(width: 70 * unit, height: 22 * unit)
                    .position(x: 292 * unit, y: (87 - 6 * progress) * unit)
                    .opacity(alternateNavigationNameOpacity(progress))
                    .allowsHitTesting(false)

                Image("AlternateTopBlush")
                    .resizable()
                    .frame(width: 487 * unit, height: 101 * unit)
                    .position(x: 189.5 * unit, y: -3.5 * unit)
                    .allowsHitTesting(false)

                Button(action: onBack) {
                    Image("AlternateBackArrow")
                        .resizable()
                        .frame(width: 48 * unit, height: 48 * unit)
                }
                .buttonStyle(.plain)
                .position(x: 36 * unit, y: 85 * unit)
                .accessibilityLabel("返回上一页")
            }
            .frame(width: geometry.size.width, height: geometry.size.height)
            .clipped()
        }
        .ignoresSafeArea()
        .preferredColorScheme(.light)
    }

    @ViewBuilder
    private func backgroundDecorations(unit: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            backgroundImage("AlternateBackgroundVector4", x: 336, y: 94, width: 135, height: 681, unit: unit)
            backgroundImage("AlternateBackgroundVector2", x: -392, y: 300, width: 579.155, height: 319.945, unit: unit)
            backgroundImage("AlternateBackgroundEllipse10", x: -138, y: 359, width: 402, height: 687, unit: unit)
            backgroundImage("BackgroundEllipse11", x: -126, y: 432, width: 336, height: 605, unit: unit)
        }
        .frame(width: 393 * unit, height: 852 * unit, alignment: .topLeading)
        .blur(radius: 15 * unit)
        .overlay(Color.white.opacity(0.4))
        .allowsHitTesting(false)
    }

    private func backgroundImage(
        _ name: String, x: CGFloat, y: CGFloat,
        width: CGFloat, height: CGFloat, unit: CGFloat
    ) -> some View {
        Image(name)
            .resizable()
            .frame(width: width * unit, height: height * unit)
            .position(x: (x + width / 2) * unit, y: (y + height / 2) * unit)
    }
}

private struct AlternatePhotoGallery: View {
    let unit: CGFloat

    var body: some View {
        ZStack(alignment: .topLeading) {
            photo("PhotoMain", x: 0, y: 0, width: 320, height: 190)
            date("(07.30)", x: 324, y: 170)
            photo("PhotoSea", x: 160, y: 190, width: 160, height: 213)
            date("(07.29)", x: 95, y: 379)
            photo("PhotoCat", x: 32, y: 403, width: 128, height: 128)
            date("(07.29)", x: 164, y: 511)
            photo("PhotoSea", x: 160, y: 531, width: 159, height: 112)
            photo("PhotoFourth", x: 160, y: 531, width: 159, height: 112)
            date("(07.24)", x: 323, y: 623)
        }
        .frame(width: 393 * unit, height: 980 * unit, alignment: .topLeading)
    }

    private func photo(
        _ name: String, x: CGFloat, y: CGFloat,
        width: CGFloat, height: CGFloat
    ) -> some View {
        Image(name)
            .resizable()
            .scaledToFill()
            .frame(width: width * unit, height: height * unit)
            .clipped()
            .position(x: (x + width / 2) * unit, y: (y + height / 2) * unit)
    }

    private func date(_ title: String, x: CGFloat, y: CGFloat) -> some View {
        Text(title)
            .font(.system(size: 14 * unit, design: .monospaced))
            .foregroundStyle(.black)
            .fixedSize()
            .position(x: (x + 30) * unit, y: (y + 10) * unit)
    }
}

private struct AlternateProfileColorBlock: Identifiable {
    let id: String
    let title: String?
    let color: Color
    let x: CGFloat
    let y: CGFloat
    let width: CGFloat
    let height: CGFloat
    let rise: CGFloat

    static let all: [AlternateProfileColorBlock] = [
        .init(id: "pink", title: "波比波：）", color: Color(red: 1, green: 0.755, blue: 0.943), x: 40, y: 195, width: 120, height: 24, rise: 116),
        .init(id: "cyanWord", title: "的", color: Color(red: 0.696, green: 0.995, blue: 1), x: 160, y: 219, width: 16, height: 24, rise: 139),
        .init(id: "green", title: "个人", color: Color(red: 0.686, green: 1, blue: 0.828), x: 176, y: 243, width: 32, height: 24, rise: 158),
        .init(id: "purple", title: "主页", color: Color(red: 0.790, green: 0.753, blue: 1), x: 208, y: 219, width: 32, height: 24, rise: 142),
    ]
}

private struct AlternateHeaderSnapBehavior: ScrollTargetBehavior {
    let distance: CGFloat

    func updateTarget(_ target: inout ScrollTarget, context: TargetContext) {
        let destination = target.rect.origin.y
        guard destination > 0, destination < distance else { return }
        target.rect.origin.y = destination >= distance * 0.55 ? distance : 0
    }
}

private struct AlternateProfileScrollOffsetKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
        value = nextValue()
    }
}

private func alternatePhase(_ value: CGFloat, start: CGFloat, end: CGFloat) -> CGFloat {
    min(max((value - start) / (end - start), 0), 1)
}

private func alternateCenterScale(_ phase: CGFloat) -> CGFloat {
    phase <= 0.25
        ? 1 + 0.08 * phase / 0.25
        : max(0.1, 1.08 - 0.98 * (phase - 0.25) / 0.75)
}

private func alternateNavigationNameOpacity(_ progress: CGFloat) -> CGFloat {
    if progress <= 0.4 { return 0 }
    if progress < 0.65 { return (progress - 0.4) / 0.25 * 0.556 }
    if progress < 0.85 { return 0.556 + (progress - 0.65) / 0.2 * 0.444 }
    return 1
}
