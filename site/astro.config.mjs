// The Pyrite website: the guides (src/content/docs/guide) and the API reference (made by scripts/prepare.mjs from the
// doc comments of Pyrite/src). See README.md.
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import fs from "node:fs";

const grammar = JSON.parse(fs.readFileSync(new URL("./cshift.tmLanguage.json", import.meta.url), "utf8"));
const groups = fs.existsSync(new URL("./src/reference-groups.json", import.meta.url))
    ? JSON.parse(fs.readFileSync(new URL("./src/reference-groups.json", import.meta.url), "utf8"))
    : [];
const repo = process.env.SITE_REPO ?? "https://github.com/Pyrdacor/Pyrite";

export default defineConfig({
    site: process.env.SITE_URL ?? "https://pyrdacor.github.io",
    base: process.env.SITE_BASE ?? "/Pyrite",
    trailingSlash: "always",
    integrations: [
        starlight({
            title: "Pyrite",
            description: "A 2D game framework for CShift: scenes, sprites, tile maps, input actions and assets.",
            social: [{ icon: "github", label: "GitHub", href: repo }],
            customCss: ["./src/styles/pyrite.css"],
            expressiveCode: {
                shiki: { langs: [{ ...grammar, name: "cshift", aliases: ["csh"] }] },
            },
            sidebar: [
                { label: "Guide", items: [{ autogenerate: { directory: "guide" } }] },
                {
                    label: "API reference",
                    items: [
                        { label: "Overview", link: "/reference/" },
                        ...groups.map((g) => ({ label: g.label, collapsed: true, items: [{ autogenerate: { directory: "reference/" + g.key } }] })),
                    ],
                },
            ],
        }),
    ],
});
