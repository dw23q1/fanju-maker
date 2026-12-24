import { FriendsPanel } from "@/components/FriendsPanel";
import { Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getLang } from "@/lib/i18n";
import { ME } from "@/lib/meText";

export default async function FriendsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const user = await requireUser("/friends");
  const lang = await getLang();
  return (
    <div>
      <h1 className="mb-1 text-3xl font-black">{ME[lang].tabs.friends}</h1>
      <p className="mb-5 text-sm text-muted">{ME[lang].friends.sub}</p>
      <Notice params={params} lang={lang} />
      <FriendsPanel user={user} />
    </div>
  );
}
