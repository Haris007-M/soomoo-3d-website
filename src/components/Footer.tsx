import { Logo } from "./Logo";
import { Reveal } from "./Reveal";

export function Footer() {
  return (
    <footer className="rounded-t-[2rem] bg-ink px-5 pb-6 pt-8 text-paper sm:rounded-t-[3rem] sm:px-10 sm:pb-10 sm:pt-12">
      <div className="flex items-baseline justify-between gap-6 text-sm sm:text-base">
        <p className="text-paper/70">© 2026 SOOMOO</p>
        <a href="#top" className="font-medium underline-offset-4 hover:underline">
          Back to top
        </a>
      </div>
      <Reveal className="mt-20 overflow-clip sm:mt-28">
        <Logo className="w-full translate-y-full transition-transform duration-1200 ease-rise group-data-on/scene:translate-y-0 motion-reduce:translate-y-0 motion-reduce:transition-none" />
      </Reveal>
    </footer>
  );
}
