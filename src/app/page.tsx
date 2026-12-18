import { redirect } from "next/navigation";

// 首页就是广场：不登录也能直接逛，点进去时再弹登录框
export default function Home() {
  redirect("/meetups");
}
