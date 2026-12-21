// Google Places API (New)：地址自动补全。密钥只在服务器端使用（GOOGLE_MAPS_API_KEY）。
// 同一次输入用同一个 sessionToken：补全请求 + 最后一次 Place Details 按一次会话计费。
const BASE = "https://places.googleapis.com/v1";
const SYDNEY = { latitude: -33.8688, longitude: 151.2093 };

export const placesEnabled = () => Boolean(process.env.GOOGLE_MAPS_API_KEY);

export type Suggestion = { id: string; name: string; secondary: string };
export type PlaceDetail = { name: string; address: string; area: string };

export async function autocomplete(input: string, sessionToken: string): Promise<Suggestion[]> {
  const res = await fetch(`${BASE}/places:autocomplete`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY! },
    body: JSON.stringify({
      input,
      sessionToken,
      includedRegionCodes: ["au"],
      locationBias: { circle: { center: SYDNEY, radius: 50000 } },
    }),
  });
  if (!res.ok) throw new Error(`places autocomplete ${res.status}`);
  const data = (await res.json()) as {
    suggestions?: { placePrediction?: { placeId: string; structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } } } }[];
  };
  return (data.suggestions ?? [])
    .map((s) => s.placePrediction)
    .filter((p): p is NonNullable<typeof p> => Boolean(p?.placeId))
    .map((p) => ({ id: p.placeId, name: p.structuredFormat?.mainText?.text ?? "", secondary: p.structuredFormat?.secondaryText?.text ?? "" }));
}

/** 只取基础字段（Essentials 档）：格式化地址 + 地址组成部分，用来自动得出区域（suburb）。 */
export async function placeDetail(id: string, sessionToken: string, name: string): Promise<PlaceDetail> {
  const res = await fetch(`${BASE}/places/${encodeURIComponent(id)}?sessionToken=${encodeURIComponent(sessionToken)}`, {
    headers: { "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY!, "X-Goog-FieldMask": "formattedAddress,addressComponents" },
  });
  if (!res.ok) throw new Error(`places details ${res.status}`);
  const d = (await res.json()) as { formattedAddress?: string; addressComponents?: { longText: string; types: string[] }[] };
  const address = (d.formattedAddress ?? "").replace(/, Australia$/, "");
  const suburb = d.addressComponents?.find((c) => c.types.includes("locality"))?.longText;
  return { name: name || address.split(",")[0], address, area: suburb ?? areaFromAddress(address) };
}

/** 没有 Places 结果时从地址文字里猜区域：“…, Camperdown NSW 2006” → Camperdown；猜不到就是“悉尼”。 */
export function areaFromAddress(address: string): string {
  const m = address.match(/(?:^|,)\s*([A-Za-z][A-Za-z' -]*?)\s+(?:NSW|New South Wales)\b/i);
  return m ? m[1].trim().replace(/\b\w/g, (c) => c.toUpperCase()) : "悉尼";
}
