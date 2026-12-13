import { readFileSync, mkdirSync, mkdtempSync, renameSync, rmdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, join } from "node:path";

const manifest = JSON.parse(readFileSync("../manifest.json", "utf8"));
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const versions = JSON.parse(readFileSync("../versions.json", "utf8"));
if (pkg.name !== manifest.id || pkg.version !== manifest.version ||
    versions[manifest.version] !== manifest.minAppVersion) throw Error("Version metadata mismatch");
const dist = resolve("../dist");
mkdirSync(dist, {recursive: true});
const tmp = mkdtempSync(join(dist, "build-"));
const archive = manifest.id + "-" + manifest.version + ".zip";
execFileSync("zip", ["-q", "-X", "-j", join(tmp, archive), "../manifest.json", "main.js", "styles.css"]);
renameSync(join(tmp, archive), join(dist, archive));
rmdirSync(tmp);
console.log("Created", archive);
