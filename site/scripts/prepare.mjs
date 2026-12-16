// Generates the API reference of the site (src/content/docs/reference) before Astro builds it, from the JSON of
// `cshiftc doc` for the Pyrite library: an overview, and a page for every struct, interface, enum and union, grouped by
// the folder of its source file (Pyrite/src/Scene -> "Scene"). `[Name]` in a doc comment links to the page of the
// declaration; names of the CShift standard library (`[Input]`, `[Key]`) link to the CShift website.
//
// The JSON comes from $CSHIFTC (a cshiftc that knows `doc`) or from api/*.json if it is there. Generated files are not
// committed (see .gitignore).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(site, "..");
const content = path.join(site, "src/content/docs");
const base = process.env.SITE_BASE ?? "/Pyrite";
const repo = process.env.SITE_REPO ?? "https://github.com/Pyrdacor/Pyrite";
const branch = process.env.SITE_BRANCH ?? "main";
// the reference of the standard library on the CShift website (its pages are /reference/<namespace>/<type>/)
const stdlibSite = process.env.CSHIFT_SITE ?? "https://robert-schneckenhaus.github.io/CShift/v0";

// the groups of the reference, in this order: the folder of Pyrite/src -> its label
const areas = [
    ["App", "Game loop"],
    ["Scene", "Scene graph"],
    ["Tweens", "Tweens and timers"],
    ["Particles", "Particles"],
    ["Audio", "Sound"],
    ["Rendering", "Rendering"],
    ["Tiles", "Tile maps"],
    ["Raycasting", "3D (raycaster)"],
    ["Input", "Input"],
    ["Assets", "Assets"],
    ["Text", "Text"],
    ["Math", "Math"],
];

function loadApi() {
    const apiDir = path.join(site, "api");
    if (process.env.CSHIFTC) {
        fs.mkdirSync(apiDir, { recursive: true });
        // run from the root of the repository: the JSON then has the files as paths of the repository (Pyrite/src/...)
        execFileSync(process.env.CSHIFTC, ["doc", "Pyrite", "-o", path.join(apiDir, "pyrite.json")], { stdio: "inherit", cwd: root });
        execFileSync(process.env.CSHIFTC, ["doc", "-o", path.join(apiDir, "stdlib.json")], { stdio: "inherit" });
    }
    const read = (f) => (fs.existsSync(path.join(apiDir, f)) ? JSON.parse(fs.readFileSync(path.join(apiDir, f), "utf8")) : null);
    const pyrite = read("pyrite.json");
    if (!pyrite) return null;
    // the tests are functions that cshiftc makes of the test blocks: not part of the API
    pyrite.items = pyrite.items.filter((i) => !i.file.includes("/Tests/") && !i.name.startsWith("CShiftTest_"));
    for (const i of pyrite.items) i.file = i.file.replace(/\\/g, "/").replace(/^.*?(?=Pyrite\/src\/)/, "");
    return { pyrite, stdlib: read("stdlib.json") };
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const hasPage = (item) => ["struct", "interface", "enum", "error", "union"].includes(item.kind);

function area(item) {
    const m = item.file.match(/Pyrite\/src\/([^/]+)\//);
    const folder = m ? m[1] : "";
    return areas.some(([f]) => f === folder) ? folder : "Other";
}

const itemUrl = (item) => `${base}/reference/${slug(area(item))}/${slug(item.name)}/`;

// The names a link ([InputMap.Read]) can use -> the URL of the page or section. Pyrite's names come first, so they
// win over a name of the standard library.
function linkTargets(api) {
    const map = new Map();
    const add = (key, url) => {
        if (!map.has(key)) map.set(key, url);
    };
    for (const item of api.pyrite.items) {
        const url = hasPage(item) ? itemUrl(item) : `${base}/reference/${slug(area(item))}/#${slug(item.name)}`;
        add(item.name, url);
        add("Pyrite." + item.name, url);
        for (const m of item.members ?? []) {
            add(item.name + "." + m.name, url + "#" + slug(m.name));
            add("Pyrite." + item.name + "." + m.name, url + "#" + slug(m.name));
        }
    }
    if (api.stdlib) {
        // the CShift site: a page per namespace ("global" for the global one, "builtin" for the built-in types) and type
        const group = (i) => (i.builtin ? "builtin" : i.namespace === "" ? "global" : slug(i.namespace));
        for (const item of api.stdlib.items) {
            const url = hasPage(item) ? `${stdlibSite}/reference/${group(item)}/${slug(item.name)}/` : `${stdlibSite}/reference/${group(item)}/#${slug(item.name)}`;
            add(item.name, url);
            if (item.namespace) add(item.namespace + "." + item.name, url);
            for (const m of item.members ?? []) add(item.name + "." + m.name, url.replace(/#.*$/, "") + "#" + slug(m.name));
        }
    }
    return map;
}

const linkKey = (s) => {
    let depth = 0;
    let out = "";
    for (const c of s) {
        if (c === "<") depth++;
        else if (c === ">") depth--;
        else if (depth === 0 && c !== " ") out += c;
    }
    return out;
};

// Markdown of a doc comment: [Name] becomes a link to the declaration, code blocks without a language are CShift.
function renderMarkdown(text, targets) {
    if (!text) return "";
    let fence = false;
    return text
        .split("\n")
        .map((line) => {
            const t = line.trim();
            if (t.startsWith("```")) {
                fence = !fence;
                return fence && t === "```" ? line.replace("```", "```cshift") : line;
            }
            if (fence) return line;
            let out = "";
            let code = false;
            for (let i = 0; i < line.length; i++) {
                const c = line[i];
                if (c === "`") code = !code;
                if (c === "[" && !code) {
                    const close = line.indexOf("]", i + 1);
                    const next = line[close + 1];
                    const inner = close > i ? line.slice(i + 1, close) : "";
                    if (close > i + 1 && next !== "(" && next !== "[" && /^[A-Za-z_][\w.<>, ]*$/.test(inner)) {
                        const url = targets.get(linkKey(inner));
                        out += url ? `[\`${inner}\`](${url})` : "`" + inner + "`";
                        i = close;
                        continue;
                    }
                }
                out += !code && c === "<" ? "&lt;" : c;
            }
            return out;
        })
        .join("\n");
}

// The parts of a doc comment after the description: parameters, result, errors, panics, ...
function renderTags(doc, targets) {
    if (!doc) return "";
    const r = (s) => renderMarkdown(s, targets);
    const out = [];
    if (doc.params.length) out.push("**Parameters**\n\n" + doc.params.map((p) => `- \`${p.name}\`: ${r(p.text)}`).join("\n"));
    if (doc.returns) out.push("**Returns** " + r(doc.returns));
    if (doc.errors.length) out.push("**Errors**\n\n" + doc.errors.map((e) => `- ${r("[" + e.name + "]")}: ${r(e.text)}`).join("\n"));
    if (doc.panics) out.push("**Panics** " + r(doc.panics));
    if (doc.deprecated) out.push(":::caution[Deprecated]\n" + r(doc.deprecated) + "\n:::");
    if (doc.see.length) out.push("**See also** " + doc.see.map((s) => r("[" + s.name + "]") + (s.text ? " " + r(s.text) : "")).join(", "));
    return out.join("\n\n");
}

const yamlString = (s) => JSON.stringify(s);
const code = (signature) => "```cshift\n" + signature + "\n```";
const summary = (doc, targets) => (doc ? renderMarkdown(doc.summary, targets).replace(/\n/g, " ").replace(/\|/g, "\\|") : "");
const sourceLink = (item) => `${repo}/blob/${branch}/${item.file}#L${item.line}`;

// The members of one name: a heading, then each overload's signature and documentation.
function renderMembers(name, list, targets) {
    const parts = [`### ${name}`];
    for (const m of list) {
        parts.push(code(m.signature));
        if (m.doc) {
            parts.push(renderMarkdown(m.doc.description, targets));
            const tags = renderTags(m.doc, targets);
            if (tags) parts.push(tags);
        }
    }
    return parts.join("\n\n");
}

// A summary table of members, then their sections.
function renderMemberList(label, list, targets) {
    const names = [...new Set(list.map((m) => m.name))];
    const parts = [`## ${label}\n\n| Name | Description |\n|---|---|\n` +
        names.map((n) => `| [\`${n}\`](#${slug(n)}) | ${summary(list.find((m) => m.name === n).doc, targets)} |`).join("\n")];
    for (const n of names) parts.push(renderMembers(n, list.filter((m) => m.name === n), targets));
    return parts.join("\n\n");
}

function frontMatter(title, description, extra = []) {
    return ["---", "title: " + yamlString(title), "description: " + yamlString(description || title), ...extra, "---", ""].join("\n");
}

const kindName = { struct: "Struct", interface: "Interface", enum: "Enum", error: "Error enum", union: "Union" };

function typeTitle(item) {
    const m = item.signature.match(/^(?:struct|interface|union|enum|error) ([^\s:]+)/);
    return m ? m[1] : item.name;
}

function renderTypePage(item, targets) {
    const parts = [frontMatter(typeTitle(item), item.doc ? item.doc.summary : "")];
    parts.push(`<p class="py-kind">${kindName[item.kind]} · namespace Pyrite · <a href="${sourceLink(item)}">${item.file}</a></p>`);
    parts.push(code(item.signature));
    if (item.doc) {
        parts.push(renderMarkdown(item.doc.description, targets));
        const tags = renderTags(item.doc, targets);
        if (tags) parts.push(tags);
    }
    const members = item.members ?? [];
    const groups = [
        ["Values", members.filter((m) => m.kind === "value")],
        ["Constants", members.filter((m) => m.kind === "const")],
        ["Fields", members.filter((m) => m.kind === "field")],
        ["Static methods", members.filter((m) => m.kind === "method" && m.static)],
        ["Methods", members.filter((m) => m.kind === "method" && !m.static)],
    ];
    for (const [label, list] of groups) {
        if (!list.length) continue;
        if (label === "Values") {
            parts.push("## Values\n\n| Value | Number | Description |\n|---|---|---|\n" +
                list.map((m) => `| <span id="${slug(m.name)}">\`${m.name}\`</span> | \`${m.value ?? ""}\` | ${summary(m.doc, targets)} |`).join("\n"));
            continue;
        }
        if (label === "Constants") {
            parts.push(renderMemberList(label, list.map((m) => (m.value != null ? { ...m, signature: m.signature + " = " + JSON.stringify(m.value) } : m)), targets));
            continue;
        }
        parts.push(renderMemberList(label, list, targets));
    }
    return parts.join("\n\n") + "\n";
}

function renderAreaPage(label, items, targets, order) {
    const parts = [frontMatter(label, `The ${label.toLowerCase()} part of Pyrite`, ["sidebar:", "  label: Overview", "  order: 0"])];
    const types = items.filter(hasPage);
    if (types.length) {
        parts.push("| Type | Description |\n|---|---|\n" +
            types.map((t) => `| [\`${typeTitle(t)}\`](${itemUrl(t)}) | ${summary(t.doc, targets)} |`).join("\n"));
    }
    for (const [title, kind] of [["Constants", "const"], ["Functions", "function"]]) {
        const list = items.filter((i) => i.kind === kind);
        if (list.length) parts.push(renderMemberList(title, list, targets));
    }
    return parts.join("\n\n") + "\n";
}

function writeReference(api) {
    const targets = linkTargets(api);
    const dir = path.join(content, "reference");
    fs.rmSync(dir, { recursive: true, force: true });
    const used = [...areas, ["Other", "Other"]].filter(([f]) => api.pyrite.items.some((i) => area(i) === f));
    let pages = 0;
    for (const [folder, label] of used) {
        const items = api.pyrite.items.filter((i) => area(i) === folder)
            .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
        const gdir = path.join(dir, slug(folder));
        fs.mkdirSync(gdir, { recursive: true });
        fs.writeFileSync(path.join(gdir, "index.md"), renderAreaPage(label, items, targets));
        pages++;
        for (const item of items.filter(hasPage)) {
            fs.writeFileSync(path.join(gdir, slug(item.name) + ".md"), renderTypePage(item, targets));
            pages++;
        }
    }
    const ns = api.pyrite.namespaces.find((n) => n.name === "Pyrite");
    const index = [frontMatter("API reference", "Every public type of Pyrite, from its doc comments", ["sidebar:", "  label: Overview", "  order: 0"]),
        (ns && ns.doc ? renderMarkdown(ns.doc.description, targets) + "\n\n" : "") +
        `The reference is made from the doc comments of [Pyrite/src](${repo}/tree/${branch}/Pyrite/src) by \`cshiftc doc\` (CShift ${api.pyrite.version}). ` +
        `Types of the CShift standard library (\`Input\`, \`Image\`, \`Vector2\`, ...) link to the [CShift reference](${stdlibSite}/reference/).`,
        ...used.map(([folder, label]) => {
            const types = api.pyrite.items.filter((i) => area(i) === folder && hasPage(i))
                .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
            return `## ${label}\n\n| Type | Description |\n|---|---|\n` +
                types.map((t) => `| [\`${typeTitle(t)}\`](${itemUrl(t)}) | ${summary(t.doc, targets)} |`).join("\n");
        })];
    fs.writeFileSync(path.join(dir, "index.md"), index.join("\n\n") + "\n");
    fs.writeFileSync(path.join(site, "src/reference-groups.json"), JSON.stringify(used.map(([folder, label]) => ({ key: slug(folder), label }))));
    return pages + 1;
}

const api = loadApi();
if (api) {
    console.log(`reference: ${writeReference(api)} pages`);
} else {
    // without the JSON the site has the guides only
    fs.rmSync(path.join(content, "reference"), { recursive: true, force: true });
    fs.writeFileSync(path.join(site, "src/reference-groups.json"), "[]");
    console.log("reference: no JSON (set CSHIFTC or put api/pyrite.json there), skipped");
}
