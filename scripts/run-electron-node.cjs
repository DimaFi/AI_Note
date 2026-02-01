const { spawn } = require("node:child_process");
const path = require("node:path");

const target = process.argv[2];
if (!target) {
  console.error("Usage: node scripts/run-electron-node.cjs <script>");
  process.exit(1);
}

let electronBinary;
try {
  electronBinary = require("electron");
} catch (error) {
  console.error("Electron is not installed. Run npm install first.");
  process.exit(1);
}

const resolvedTarget = path.isAbsolute(target) ? target : path.join(process.cwd(), target);
const child = spawn(electronBinary, [resolvedTarget], {
  stdio: "inherit",
  env: {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1"
  }
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
