import Link from "next/link";
import { Icon } from "./Icon";
import LogoutButton from "./LogoutButton";

const NAV = [
  { key: "home", href: "/", label: "ホーム", icon: "home" },
  { key: "ask", href: "/ask", label: "相談する", icon: "chat" },
] as const;

// ログインのあとの画面で共通のヘッダー（ビルの名前、メニュー、ログアウト）
export default function AppHeader({ buildingName, current }: { buildingName: string; current: "home" | "ask" }) {
  return (
    <header className="border-t-4 border-b border-t-brand-500 border-b-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
        <Link href="/" className="mr-auto flex min-w-0 items-center gap-2.5 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-brand-500 text-white">
            <Icon name="building" className="size-5" />
          </span>
          <span className="truncate text-[15px] font-semibold tracking-tight">テナントポータル</span>
          <span className="h-4 w-px shrink-0 bg-slate-300" aria-hidden="true" />
          <span className="truncate text-sm text-slate-600">{buildingName}</span>
        </Link>
        <nav
          aria-label="メインメニュー"
          className="order-last -mx-4 flex w-[calc(100%+2rem)] border-t border-slate-100 px-2 sm:order-none sm:mx-0 sm:w-auto sm:border-0 sm:px-0"
        >
          {NAV.map((item) => {
            const on = item.key === current;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-3 py-3 text-sm sm:flex-none sm:py-[18px] ${
                  on ? "border-accent-400 font-medium text-brand-700" : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon name={item.icon} className="size-[18px]" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <LogoutButton />
      </div>
    </header>
  );
}
