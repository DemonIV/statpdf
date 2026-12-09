import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        AppBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// The Capacitor bridge with a router for the site's static export.
final class AppBridgeViewController: CAPBridgeViewController {
    override func router() -> Router {
        StaticExportRouter()
    }
}

/// Maps request paths to the files of a Next.js static export.
///
/// The export writes one HTML file per route (`/pdf/merge-pdf` → `pdf/merge-pdf.html`).
/// Capacitor's default router answers every extensionless path with `/index.html`,
/// which suits single-page apps but would show the home page whenever the web view
/// loads a page directly (a reload, or a navigation Next.js does not handle itself).
/// Client-side navigations fetch `.txt` payloads, which have an extension and are
/// served as they are.
struct StaticExportRouter: Router {
    var basePath: String = ""

    func route(for path: String) -> String {
        if !URL(fileURLWithPath: path).pathExtension.isEmpty {
            return basePath + path
        }

        var route = path
        while route.count > 1 && route.hasSuffix("/") {
            route.removeLast()
        }
        if route == "/" || route.isEmpty {
            return basePath + "/index.html"
        }

        let files = FileManager.default
        for candidate in [route + ".html", route + "/index.html"] where files.fileExists(atPath: basePath + candidate) {
            return basePath + candidate
        }
        // An unknown path gets the export's 404 page, which links back to the tools.
        let notFound = basePath + "/404.html"
        return files.fileExists(atPath: notFound) ? notFound : basePath + "/index.html"
    }
}
