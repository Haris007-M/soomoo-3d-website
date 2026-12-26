import { LiquidGlass } from "./LiquidGlass";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-4 sm:px-10 sm:py-6">
      <LiquidGlass className="pointer-events-auto rounded-full px-5 py-3">
        <Logo className="h-6 w-auto" />
      </LiquidGlass>
      <LiquidGlass className="pointer-events-auto rounded-full transition-transform duration-300 hover:scale-[1.04]">
        <a href="#collection" className="block rounded-full px-6 py-3.5 text-sm font-semibold">
          View collection
        </a>
      </LiquidGlass>
    </header>
  );
}
