import Image from "next/image";
import { PRODUCTS } from "@/lib/products";
import { Reveal } from "./Reveal";
import { SplitText } from "./SplitText";

const SIZES = "(min-width: 1280px) 20vw, (min-width: 768px) 33vw, 50vw";

export function Collection() {
  return (
    <section id="collection" className="px-5 pb-16 pt-32 sm:px-10 sm:pb-24 sm:pt-40">
      <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <h2 className="text-[clamp(3.4rem,10vw,11rem)] font-semibold leading-[0.9] tracking-[-0.05em]">
          <SplitText text="The collection" />
        </h2>
        <p className="max-w-xs text-pretty text-lg leading-snug lg:pb-3">
          Ten pieces that work alone, and better over each other. Start with a hoodie, finish with a coat.
        </p>
      </Reveal>
      <ul className="mt-14 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-5">
        {PRODUCTS.map((product) => (
          <li key={product.slug} className="group glass-still rounded-3xl p-2 transition-transform duration-500 ease-rise hover:-translate-y-1.5 sm:p-2.5">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-white">
              <Image src={product.image} alt={product.name} fill sizes={SIZES} className="object-cover" />
              {product.hoverImage && (
                <Image
                  src={product.hoverImage}
                  alt=""
                  fill
                  sizes={SIZES}
                  className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
              )}
            </div>
            <div className="px-2 pb-2.5 pt-4">
              <h3 className="font-semibold leading-snug">{product.name}</h3>
              <p className="mt-0.5 text-sm text-ink/75">{product.category}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
