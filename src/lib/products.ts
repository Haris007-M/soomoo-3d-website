export type Product = {
  slug: string;
  name: string;
  category: "Jackets" | "Coats" | "Hoodies";
  image: string;
  /** Second photo, shown on hover. */
  hoverImage?: string;
};

export const PRODUCTS: Product[] = [
  { slug: "classic-bomber-jacket", name: "Classic bomber jacket", category: "Jackets", image: "/products/classic-bomber-jacket-2.jpg", hoverImage: "/products/classic-bomber-jacket-1.jpg" },
  { slug: "leather-flight-jacket", name: "Leather flight jacket", category: "Jackets", image: "/products/leather-flight-jacket-2.jpg", hoverImage: "/products/leather-flight-jacket-1.jpg" },
  { slug: "puffer-jacket", name: "Puffer jacket", category: "Jackets", image: "/products/puffer-jacket-2.jpg", hoverImage: "/products/puffer-jacket-1.jpg" },
  { slug: "camel-wool-shacket", name: "Camel wool shacket", category: "Coats", image: "/products/camel-wool-shacket-2.jpg" },
  { slug: "leather-biker-racer-jacket", name: "Leather biker racer jacket", category: "Jackets", image: "/products/leather-biker-racer-jacket-2.jpg", hoverImage: "/products/leather-biker-racer-jacket-1.jpg" },
  { slug: "black-zip-hoodie", name: "Black zip hoodie", category: "Hoodies", image: "/products/black-zip-hoodie-2.jpg" },
  { slug: "sherpa-lined-denim-jacket", name: "Sherpa-lined denim jacket", category: "Jackets", image: "/products/sherpa-lined-denim-jacket-2.jpg", hoverImage: "/products/sherpa-lined-denim-jacket-1.jpg" },
  { slug: "stand-collar-bomber", name: "Stand-collar bomber", category: "Jackets", image: "/products/stand-collar-bomber-2.jpg", hoverImage: "/products/stand-collar-bomber-1.jpg" },
  { slug: "utility-fleece-jacket", name: "Utility fleece jacket", category: "Jackets", image: "/products/utility-fleece-jacket-2.jpg", hoverImage: "/products/utility-fleece-jacket-1.jpg" },
  { slug: "varsity-jacket", name: "Varsity jacket", category: "Jackets", image: "/products/varsity-jacket-1.jpg", hoverImage: "/products/varsity-jacket-2.jpg" },
];
