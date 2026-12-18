// 系统凑局时选餐厅：优先同区域同菜系，其次同菜系、同区域。餐厅列表在管理后台维护。
export type Restaurant = { name: string; address: string; area: string; cuisine: string; budgetMin: number; budgetMax: number };

export const FALLBACK_RESTAURANT: Restaurant = {
  name: "餐厅待定",
  address: "成局后在留言板商量",
  area: "CBD",
  cuisine: "不限",
  budgetMin: 20,
  budgetMax: 40,
};

export function pickRestaurant<R extends Restaurant>(list: R[], area: string, cuisine: string | null): R | Restaurant {
  return (
    list.find((r) => r.area === area && r.cuisine === cuisine) ??
    list.find((r) => r.cuisine === cuisine) ??
    list.find((r) => r.area === area) ??
    list[0] ??
    { ...FALLBACK_RESTAURANT, area }
  );
}
