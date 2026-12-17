// 系统凑局时自动选的餐厅。下面都是占位示例，上线前换成真实合作/常去的餐厅。
export type Restaurant = { name: string; address: string; area: string; cuisine: string; budget: [number, number] };

export const SYSTEM_RESTAURANTS: Restaurant[] = [
  { name: "示例川菜馆", address: "请替换为真实地址（CBD）", area: "CBD", cuisine: "川菜", budget: [25, 40] },
  { name: "示例火锅店", address: "请替换为真实地址（Haymarket）", area: "Haymarket / Chinatown", cuisine: "火锅", budget: [35, 55] },
  { name: "示例粤式茶餐厅", address: "请替换为真实地址（Ultimo）", area: "Ultimo / UTS", cuisine: "粤菜", budget: [20, 35] },
  { name: "示例日料", address: "请替换为真实地址（Kensington）", area: "Kensington / UNSW", cuisine: "日料", budget: [25, 45] },
  { name: "示例韩式烤肉", address: "请替换为真实地址（Chatswood）", area: "Chatswood", cuisine: "烧烤", budget: [30, 50] },
];

export function pickRestaurant(area: string, cuisine: string | null): Restaurant {
  return (
    SYSTEM_RESTAURANTS.find((r) => r.area === area && r.cuisine === cuisine) ??
    SYSTEM_RESTAURANTS.find((r) => r.cuisine === cuisine) ??
    SYSTEM_RESTAURANTS.find((r) => r.area === area) ??
    SYSTEM_RESTAURANTS[0]
  );
}
