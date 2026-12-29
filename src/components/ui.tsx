import { errorText } from "@/lib/errors";
import { avatarColor } from "@/lib/profile";

export function Avatar({
  name,
  url,
  size = 44,
}: {
  name: string;
  url?: string | null;
  size?: number;
}) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full font-bold text-white"
      style={{
        width: size,
        height: size,
        background: avatarColor(name),
        fontSize: size * 0.42,
      }}
      aria-label={name}
    >
      {name.slice(0, 1)}
    </span>
  );
}

export function Notice({
  params,
  lang = "zh",
}: {
  params: Record<string, string | string[] | undefined>;
  lang?: "zh" | "en";
}) {
  const error = typeof params.error === "string" ? params.error : null;
  const ok = (
    [
      ["saved", "已保存"],
      ["departed", "已发车，已通知所有加入的人"],
      ["created", "已发起，把邀请链接发给朋友吧"],
      [
        "rated",
        "已提交。只有双方都选“想再见”才会成为搭子，单方面的选择对方永远不知道",
      ],
      ["reported", "已收到，我们会人工处理"],
      ["blocked", "已拉黑，你们以后不会在同一个局里"],
      ["voted", "投票已保存"],
      ["picked", "时间已定，已通知所有加入的人"],
      ["requested", "已报名。凑够 4 个人就会自动成局"],
      ["appealed", "申诉已提交，人工审核前这条记录仍会显示"],
      ["sent", "登录链接已发到你的邮箱，15 分钟内有效"],
      ["rerun", "已重新凑局"],
      ["feedback", "收到了，谢谢你告诉我们"],
      ["deleted", "账号已注销，你的资料已删除"],
    ] as const
  ).find(([k]) => params[k]);
  const EN: Record<string, string> = {
    saved: "Saved",
    departed: "It's on. Everyone who joined has been notified",
    created: "Posted. Share the invite link with friends",
    voted: "Vote saved",
    picked: "Time set. Everyone who joined has been notified",
    rated: "Saved. You become friends only if you both pick “again”. One-sided choices are never shown",
    reported: "Got it. A person will look into this",
    blocked: "Blocked. You won't be in the same plan again",
    appealed: "Appeal sent. The record stays visible until a person reviews it",
    feedback: "Got it. Thanks for telling us",
    deleted: "Your account is closed and your details are deleted",
    sent: "Login link sent. It works for 15 minutes",
  };
  const okText = ok && (lang === "en" && EN[ok[0]] ? EN[ok[0]] : ok[1]);
  if (error)
    return (
      <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
        {errorText(error, lang)}
      </p>
    );
  if (ok)
    return (
      <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        {okText}
      </p>
    );
  return null;
}

export function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="mb-6">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-base font-bold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
      {children}
    </p>
  );
}

export const budgetText = (
  min?: number | null,
  max?: number | null,
  lang: "zh" | "en" = "zh",
) =>
  lang === "en"
    ? min && max
      ? `$${min}–${max} each`
      : min
        ? `from $${min} each`
        : max
          ? `up to $${max} each`
          : "any budget"
    : min && max
      ? `人均 $${min}–${max}`
      : min
        ? `人均 $${min} 起`
        : max
          ? `人均 $${max} 以内`
          : "预算不限";
