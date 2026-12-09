import { describe, expect, it } from "vitest";
import postcss from "postcss";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

describe("chaîne CSS après mise à jour des dépendances de sécurité", () => {
  it("génère les utilitaires, les préfixes et une source map en mémoire", async () => {
    const source = "@tailwind utilities;\n.probe { user-select: none; }";
    const result = await postcss([
      tailwindcss({
        content: [{ raw: '<div class="flex items-center p-4"></div>', extension: "html" }],
        corePlugins: { preflight: false },
        plugins: [],
      }),
      autoprefixer({ overrideBrowserslist: ["Safari 12"] }),
    ]).process(source, {
      from: "securite.css",
      to: "securite.output.css",
      map: { inline: false, annotation: false },
    });

    const declarations: Record<string, Record<string, string>> = {};
    result.root.walkRules((rule) => {
      const values = (declarations[rule.selector] ??= {});
      rule.walkDecls((declaration) => {
        values[declaration.prop] = declaration.value;
      });
    });

    expect(declarations[".flex"]).toMatchObject({ display: "flex" });
    expect(declarations[".items-center"]).toMatchObject({ "align-items": "center" });
    expect(declarations[".p-4"]).toMatchObject({ padding: "1rem" });
    expect(declarations[".probe"]).toMatchObject({
      "-webkit-user-select": "none",
      "user-select": "none",
    });
    expect(result.map?.toJSON().sourcesContent).toEqual([source]);
    expect(result.warnings()).toEqual([]);
  });
});
