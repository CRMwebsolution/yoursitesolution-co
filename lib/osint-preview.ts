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
