const fs = require("node:fs");
const path = require("node:path");

const root = process.cwd();

const filesToCopy = [
  {
    from: path.join(root, "packages", "storage-sqlite", "src", "schema.sql"),
    to: path.join(root, "packages", "storage-sqlite", "dist", "schema.sql")
  },
  {
    from: path.join(root, "apps", "server", "src", "schema.sql"),
    to: path.join(root, "apps", "server", "dist", "schema.sql")
  }
];

const dirsToCopy = [
  {
    from: path.join(root, "apps", "desktop", "renderer"),
    to: path.join(root, "apps", "desktop", "dist", "renderer")
  }
];

for (const file of filesToCopy) {
  if (!fs.existsSync(file.from)) {
    console.warn(`Missing asset: ${file.from}`);
    continue;
  }
  fs.mkdirSync(path.dirname(file.to), { recursive: true });
  fs.copyFileSync(file.from, file.to);
}

function copyDir(source, target) {
  if (!fs.existsSync(source)) {
    console.warn(`Missing asset directory: ${source}`);
    return;
  }
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const srcPath = path.join(source, entry.name);
    const destPath = path.join(target, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

for (const dir of dirsToCopy) {
  copyDir(dir.from, dir.to);
}
