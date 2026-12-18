import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const [, , mode = "dev", ...extraArgs] = process.argv;

function resolvePort(args) {
  const shortIdx = args.indexOf("-p");
  if (shortIdx !== -1 && args[shortIdx + 1]) return args[shortIdx + 1];
  const longIdx = args.indexOf("--port");
  if (longIdx !== -1 && args[longIdx + 1]) return args[longIdx + 1];
  return process.env.PORT || "3001";
}

function findChromeBinary() {
  if (process.platform === "win32") {
    const candidates = [
      path.join(process.env.ProgramFiles || "C:\\Program Files", "Google\\Chrome\\Application\\chrome.exe"),
      path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Google\\Chrome\\Application\\chrome.exe"),
      path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe")
    ];
    return candidates.find((candidate) => candidate && existsSync(candidate)) || null;
  }
  if (process.platform === "darwin") {
    return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  }
  return "google-chrome";
}

function launchChrome(url) {
  try {
    const chromePath = findChromeBinary();
    if (process.platform === "win32") {
      if (chromePath) {
        const proc = spawn(chromePath, [url], { detached: true, stdio: "ignore", windowsHide: false });
        proc.unref();
        return;
      }
      const proc = spawn("cmd.exe", ["/c", "start", "", "chrome", url], {
        detached: true,
        stdio: "ignore",
        windowsHide: true
      });
      proc.unref();
      return;
    }

    if (process.platform === "darwin") {
      const proc = spawn("open", ["-a", "Google Chrome", url], { detached: true, stdio: "ignore" });
      proc.unref();
      return;
    }

    const proc = spawn(chromePath || "google-chrome", [url], { detached: true, stdio: "ignore" });
    proc.unref();
  } catch (error) {
    console.warn("Could not auto-launch Google Chrome:", error instanceof Error ? error.message : error);
  }
}

async function waitForServerAndOpen(url) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      await fetch(url, { redirect: "manual" });
      launchChrome(url);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
}

const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const child = spawn(process.execPath, [nextBin, mode, ...extraArgs], {
  stdio: "inherit",
  env: process.env
});

const port = resolvePort(extraArgs);
const targetUrl = `http://localhost:${port}`;
const targetUrl2 = `http://localhost:3001`;
const shouldOpen = !process.env.CI && !process.env.VERCEL && process.env.ORBIT_NO_BROWSER !== "1";

if (shouldOpen) {
  void waitForServerAndOpen(targetUrl2);
  void waitForServerAndOpen(targetUrl);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on("exit", (code, signal) => {
  if (signal) {
    process.exit(1);
  }
  process.exit(code ?? 0);
});
