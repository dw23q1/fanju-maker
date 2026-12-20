import { FriendsPanel } from "@/components/FriendsPanel";
import { Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export default async function FriendsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser("/friends");
  return (
    <div>
      <h1 className="h-display mb-1 text-3xl font-bold">饭友</h1>
      <p className="mb-5 text-sm text-muted">
        吃完饭互相选了“想再见”的人。勾几个人一起约，或者把邀请链接发到微信。
      </p>
      <Notice params={params} />
      <FriendsPanel user={user} />
    </div>
  );
}
