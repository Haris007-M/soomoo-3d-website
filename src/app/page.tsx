import { Collection } from "@/components/Collection";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ScrollFilm } from "@/components/ScrollFilm";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <ScrollFilm />
        <div className="studio-light">
          <Collection />
          <Footer />
        </div>
      </main>
    </>
  );
}
