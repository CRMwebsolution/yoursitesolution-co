export interface DecodedPreviewPayload {
  v: number;
  k: string;
  n: string;
  c: string;
  co: string;
  tr: string;
  ws: string;
  f: string;
  s: number;
  sig?: string;
  w?: number;
  jt?: string;
  du?: string[];
}

export function decodePreviewToken(
  token?: string | null,
): DecodedPreviewPayload | null {
  if (!token || typeof token !== "string" || token.length > 4096) {
    return null;
  }

  try {
    const normalized = token.trim().replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + "=".repeat(padLen);
    const decoded = Buffer.from(padded, "base64").toString("utf8");
    const parsed = JSON.parse(decoded) as Partial<DecodedPreviewPayload>;

    if (!parsed || typeof parsed !== "object" || typeof parsed.n !== "string") {
      return null;
    }

    const cleanName = parsed.n.trim().slice(0, 140);
    if (!cleanName) return null;

    return {
      v: typeof parsed.v === "number" ? parsed.v : 1,
      k: typeof parsed.k === "string" ? parsed.k.slice(0, 120) : "preview",
      n: cleanName,
      c:
        typeof parsed.c === "string" &&
        parsed.c.trim() &&
        !/https?:\/\//i.test(parsed.c)
          ? parsed.c.trim().slice(0, 80)
          : "Newport",
      co:
        typeof parsed.co === "string" && parsed.co.trim()
          ? parsed.co.trim().slice(0, 60)
          : "Carteret",
      tr:
        typeof parsed.tr === "string" && parsed.tr.trim()
          ? parsed.tr.trim().slice(0, 60)
          : "general_building",
      ws:
        typeof parsed.ws === "string" && parsed.ws.trim()
          ? parsed.ws.trim().slice(0, 40)
          : "no_website",
      f:
        typeof parsed.f === "string" && parsed.f.trim()
          ? parsed.f.trim().slice(0, 40)
          : "both",
      s: typeof parsed.s === "number" ? parsed.s : 80,
      sig:
        typeof parsed.sig === "string"
          ? parsed.sig.trim().slice(0, 280)
          : undefined,
      w:
        typeof parsed.w === "number" && Number.isFinite(parsed.w)
          ? parsed.w
          : undefined,
      jt:
        typeof parsed.jt === "string" && parsed.jt.trim()
          ? parsed.jt.trim().slice(0, 100)
          : undefined,
      du: Array.isArray(parsed.du)
        ? parsed.du
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim().slice(0, 120))
            .filter(Boolean)
            .slice(0, 6)
        : undefined,
    };
  } catch {
    return null;
  }
}

export function fallbackPreviewPayload(slug: string): DecodedPreviewPayload {
  const cleaned = slug
    .replace(/^(co_|job_)/i, "")
    .replace(/[-_]+/g, " ")
    .trim();

  const titleCased = cleaned
    ? cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase())
    : "Eastern NC Contractor";

  const isJob = /^job_/i.test(slug);

  return {
    v: 1,
    k: slug || "preview",
    n: titleCased.slice(0, 120),
    c: "Morehead City",
    co: "Carteret",
    tr: isJob ? "service_admin" : "general_building",
    ws: "no_website",
    f: isJob ? "yss_agency" : "both",
    s: 80,
    jt: isJob ? "Office & Dispatch Coordinator" : undefined,
  };
}

export function getProjectScopeOptions(tradeCategory: string): string[] {
  const normalized = tradeCategory.toLowerCase();

  if (normalized.includes("marine") || normalized.includes("dock")) {
    return [
      "Boat Lift, Dock, or Bulkhead / Seawall",
      "Pier Repair or Storm Reinforcement",
      "Waterfront Decking & Pilings",
      "Other Coastal Marine Project",
    ];
  }

  if (normalized.includes("roof")) {
    return [
      "Full Roof Replacement (Shingle or Metal)",
      "Storm / Wind Damage Roof Repair",
      "Commercial / Flat Roof System",
      "Roof Inspection & Leak Estimate",
    ];
  }

  if (normalized.includes("deck") || normalized.includes("porch")) {
    return [
      "Custom Composite or Wood Deck",
      "Screened Porch / Sunroom Enclosure",
      "Exterior Stairs, Railings & Repairs",
      "Full Outdoor Living Addition",
    ];
  }

  if (
    normalized.includes("hvac") ||
    normalized.includes("plumb") ||
    normalized.includes("electr")
  ) {
    return [
      "System Replacement / New Install Quote",
      "Service Call / Diagnostic Dispatch",
      "Remodel or New-Construction Rough-In",
      "Preventative Maintenance Plan",
    ];
  }

  return [
    "Home Addition / Structural Remodel",
    "Custom Deck, Porch, or Sunroom",
    "Detached Garage / Accessory Building",
    "Full Exterior or Coastal Renovation",
  ];
}
