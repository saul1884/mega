import type { Metadata } from "next";
import { cache } from "react";
import { ensureSchema, sql } from "@/lib/db";
import { shapeFor } from "@/components/icons";
import { RecipeView } from "@/components/Recipe";
import type { Recipe } from "@/lib/recipe";

// A recipe someone shared. Anyone with the link can see it, no login needed.
// Only this one meal's name, photo, ingredients and recipe are shown.

export const dynamic = "force-dynamic";

type Shared = { name: string; tags: string[]; ingredients: string[]; photoUrl: string | null; recipe: Recipe | null };

const findShared = cache(async (token: string): Promise<Shared | null> => {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  await ensureSchema();
  const [m] = await sql()`select name, tags, ingredients, photo_url, recipe from meals where share_token = ${token}`;
  if (!m) return null;
  return { name: m.name, tags: m.tags ?? [], ingredients: m.ingredients ?? [], photoUrl: m.photo_url ?? null, recipe: m.recipe ?? null };
});

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await findShared((await params).token);
  if (!m) return { title: "M.E.G.A", robots: { index: false } };
  const description = m.ingredients.length ? m.ingredients.slice(0, 6).join(", ") : "A recipe shared from M.E.G.A";
  return {
    title: `${m.name} | M.E.G.A`,
    description,
    robots: { index: false },
    openGraph: { title: m.name, description, siteName: "M.E.G.A", ...(m.photoUrl ? { images: [m.photoUrl] } : {}) },
  };
}

function JoinCard() {
  return (
    <section className="joincard" aria-label="About M.E.G.A">
      <h2 className="joinh">Bored of cooking the same stuff over and over?</h2>
      <p>
        MEGA is the app we use to plan our dinners. Keep your go-to meals in one place, get new ideas that suit you, and get a
        shopping list made from the week&rsquo;s meals.
      </p>
      <a className="btn btn-rasp btn-big" href="/?join=1">MAKE YOUR OWN ACCOUNT</a>
    </section>
  );
}

export default async function SharedRecipe({ params }: Props) {
  const m = await findShared((await params).token);

  if (!m) {
    return (
      <div className="app shared">
        <header className="hdr hdr-orange">
          <span className="caps" style={{ fontSize: 15 }}>M.E.G.A</span>
          <h1 className="h1" style={{ fontSize: 30 }}>Recipe not found</h1>
        </header>
        <div className="scroll">
          <p className="muted" style={{ fontSize: 16 }}>This recipe isn&rsquo;t available any more.</p>
          <JoinCard />
        </div>
      </div>
    );
  }

  const sh = shapeFor(m.tags[0]);
  return (
    <div className="app shared">
      <header className={sh.hdr} style={{ paddingBottom: 22 }}>
        <div className="toprow">
          <span className="caps" style={{ fontSize: 15 }}>M.E.G.A</span>
          <svg width="72" height="72" viewBox="0 0 52 52" aria-hidden="true"><path d={sh.d} fill={sh.hfg} /></svg>
        </div>
        <h1 className="h1" style={{ fontSize: 30, letterSpacing: "0.03em" }}>{m.name}</h1>
      </header>
      <div className="scroll">
        {m.photoUrl && (
          <a href={m.photoUrl} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="photo" src={m.photoUrl} alt={`Photo of ${m.name}`} />
          </a>
        )}
        {m.ingredients.length > 0 && (
          <>
            <h2 className="sec">MAIN INGREDIENTS</h2>
            <div>
              {m.ingredients.map((i) => <div key={i} className="ing"><span className="dot" />{i}</div>)}
            </div>
          </>
        )}
        {m.recipe && <RecipeView recipe={m.recipe} />}
        <JoinCard />
      </div>
    </div>
  );
}
