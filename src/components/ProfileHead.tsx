import { parseList } from "@/lib/json";
import { Avatar } from "./ui";

/** 资料头：头像、昵称、学校专业、一句话、标签。“我”页和别人看到的资料页共用。 */
export function ProfileHead({ user, noName, stage, children, actions }: {
  user: { nickname: string | null; avatarUrl: string | null; school: string | null; major: string | null; ageRange: string | null; bio: string | null; tags: string };
  noName: string;
  /** 目标卡里填的阶段，如“大二” */
  stage?: string;
  /** 数字一行 */
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const tags = parseList(user.tags);
  const facts = [[user.school, user.major].filter(Boolean).join(" "), stage, user.ageRange].filter(Boolean);
  return (
    <header className="panel flex flex-wrap items-start gap-x-7 gap-y-5 p-5 sm:flex-nowrap sm:p-7">
      <Avatar name={user.nickname ?? "?"} url={user.avatarUrl} size={96} />
      <div className="min-w-0 flex-1 basis-[calc(100%-124px)] sm:basis-0">
        <h1 className="break-words text-[26px] font-black leading-tight">{user.nickname ?? noName}</h1>
        {facts.length > 0 && <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">{facts.map((f) => <span key={f} className="inline-block first-letter:uppercase">{f}</span>)}</p>}
        {user.bio && <p className="mt-2.5 text-[15px]">{user.bio}</p>}
        {tags.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">{tags.map((x) => <li key={x} className="rounded-full bg-sesame px-3 py-1 text-[13px]">{x}</li>)}</ul>
        )}
        {children}
      </div>
      {actions && <div className="flex w-full gap-2 sm:w-auto sm:flex-col">{actions}</div>}
    </header>
  );
}
