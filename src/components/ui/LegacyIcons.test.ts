import { createHash } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as Lucide from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { describe, expect, it } from "vitest";
import * as LegacyIcons from "./LegacyIcons";
import expected from "./__fixtures__/lucide-0.356.0.sha256.json";

// Empreintes du SVG rendu par les 44 icônes réellement utilisées avant migration,
// extraites du paquet npm lucide-react 0.356.0. Seuls les espaces de classe sont
// normalisés ; les tracés, attributs SVG et classes doivent rester identiques.
function fingerprint(svg: string) {
  const normalized = svg.replace(/class="([^"]*)"/g, (_, value: string) =>
    'class="' + value.trim().replace(/\s+/g, " ") + '"'
  );
  return createHash("sha256").update(normalized).digest("hex");
}

describe("rendu des icônes après migration Lucide", () => {
  it.each(Object.entries(expected))("conserve le SVG de %s", (name, hash) => {
    const Icon: LucideIcon = name in LegacyIcons
      ? LegacyIcons[name as keyof typeof LegacyIcons]
      : Lucide[name as keyof typeof Lucide] as LucideIcon;
    expect(fingerprint(renderToStaticMarkup(createElement(Icon)))).toBe(hash);
  });
});
