import Cocoa
import ServiceManagement

final class Launcher: NSObject, NSApplicationDelegate {
    let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
    let menu = NSMenu()
    let root = Bundle.main.bundleURL.deletingLastPathComponent().deletingLastPathComponent()
    var child: Process?
    var restartPending = false
    var probing = false
    var status = "Starting…"
    var login: NSMenuItem!

    func add(_ title: String, _ action: Selector?) -> NSMenuItem {
        let row = menu.addItem(withTitle: title, action: action, keyEquivalent: "")
        row.target = self
        return row
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
        _ = add(status, nil)
        menu.addItem(.separator())
        _ = add("Open Militia TV", #selector(visit))
        _ = add("Start", #selector(start))
        _ = add("Stop", #selector(stop))
        _ = add("Restart", #selector(restart))
        login = add("Start at Login", #selector(toggleLogin))
        login.state = SMAppService.mainApp.status == .enabled ? .on : .off
        _ = add("Quit Militia Voice", #selector(quit))
        item.menu = menu
        start()
        Timer.scheduledTimer(withTimeInterval: 4, repeats: true) { [weak self] _ in self?.check() }
    }
    func show(_ message: String) {
        status = message
        menu.items.first?.title = message
        item.button?.title = message == "Kokoro ready" ? "◉ MM Voice" : "○ MM Voice"
        item.button?.toolTip = message
    }
    func check() {
        guard let process = child, process.isRunning, !probing else { return }
        probing = true
        var req = URLRequest(url: URL(string:"http://127.0.0.1:4174/voice/status")!)
        req.timeoutInterval = 2
        URLSession.shared.dataTask(with:req) { data, _, _ in
            DispatchQueue.main.async {
                self.probing = false
                if self.child === process {
                    self.show(data == Data("militia-kokoro-v1".utf8) ? "Kokoro ready" : "Waiting for Kokoro…")
                }
            }
        }.resume()
    }
    @objc func start() {
        guard child == nil else { return }
        let p = Process()
        p.executableURL = root.appendingPathComponent("private/kokoro/env/bin/python")
        p.currentDirectoryURL = root
        p.arguments = ["-B", "voice/server.py"]
        p.terminationHandler = { process in
            DispatchQueue.main.async {
                guard self.child === process else { return }
                self.child = nil
                self.show(process.terminationStatus == 0 || process.terminationReason == .uncaughtSignal ? "Stopped" : "Server failed · check setup or port 4174")
                if self.restartPending { self.restartPending = false; self.start() }
            }
        }
        do { child = p; show("Starting…"); try p.run() }
        catch { child = nil; show("Check local Python setup") }
    }
    @objc func stop() {
        restartPending = false
        if child?.isRunning == true { child?.terminate() }
    }
    @objc func restart() {
        if child == nil { start() }
        else { stop(); restartPending = true }
    }
    @objc func visit() {
        NSWorkspace.shared.open(URL(string:"https://mini-team-divider.netlify.app/tv.html")!)
    }
    @objc func toggleLogin() {
        let service = SMAppService.mainApp
        do {
            if service.status == .enabled || service.status == .requiresApproval { try service.unregister() }
            else { try service.register() }
            if service.status == .requiresApproval { SMAppService.openSystemSettingsLoginItems() }
            login.state = service.status == .enabled ? .on : .off
        } catch { NSAlert(error:error).runModal() }
    }
    @objc func quit() { NSApp.terminate(nil) }
    func applicationWillTerminate(_ notification: Notification) { stop() }
}
let app = NSApplication.shared
let delegate = Launcher()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
