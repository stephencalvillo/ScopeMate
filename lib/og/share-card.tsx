import { FOOTER_LOGO_PATHS, FOOTER_LOGO_VIEWBOX } from "@/lib/marketing/footer-logo-paths";

export const SHARE_CARD_SIZE = { width: 1200, height: 630 };

const BLUE = "#1f4fd1";
const INK = "#171717";
const GRID = "rgba(255,255,255,0.12)";

type Category = { name: string; items: string[] };

const SAMPLE_CATEGORIES: Category[] = [
  { name: "Demolition", items: ["Remove existing cabinets", "Haul away debris"] },
  { name: "Carpentry", items: ["Install shaker-style cabinets", "Build center island"] },
  { name: "Finishes", items: ["Install tile backsplash", "Paint walls and ceiling"] },
];

function Logo({ width, color }: { width: number; color: string }) {
  const [, , w, h] = FOOTER_LOGO_VIEWBOX.split(" ").map(Number);
  return (
    <svg width={width} height={(width * h) / w} viewBox={FOOTER_LOGO_VIEWBOX}>
      {FOOTER_LOGO_PATHS.map((d, index) => (
        <path key={index} d={d} fill={color} />
      ))}
    </svg>
  );
}

function truncate(value: string, max: number) {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

/** A phone showing a ScopeBuddy scope list in the blueprint style. */
function Phone({
  title,
  location,
  categories,
}: {
  title: string;
  location: string;
  categories: Category[];
}) {
  return (
    <div
      style={{
        display: "flex",
        width: 330,
        height: 660,
        marginTop: 70,
        padding: 12,
        borderRadius: 52,
        background: INK,
        boxShadow: "14px 14px 0 0 #000",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          borderRadius: 40,
          background: "#fff",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "38px 22px 14px",
            borderBottom: `2px solid ${INK}`,
          }}
        >
          <Logo width={110} color={INK} />
          <div style={{ width: 22, height: 22, borderRadius: 11, background: "#dbe6fb" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "18px 22px 0" }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: INK, lineHeight: 1.15 }}>
            {truncate(title, 44)}
          </div>
          {location ? (
            <div style={{ fontSize: 15, color: INK, marginTop: 6 }}>{truncate(location, 34)}</div>
          ) : null}
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              marginTop: 14,
              padding: "7px 14px",
              background: BLUE,
              border: "2px solid #000",
              color: "#fff",
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            Review scope
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: INK, marginTop: 20 }}>
            Scope list
          </div>
          {categories.slice(0, 3).map((category) => (
            <div
              key={category.name}
              style={{
                display: "flex",
                flexDirection: "column",
                marginTop: 10,
                padding: "10px 12px",
                border: `2px solid ${INK}`,
              }}
            >
              <div style={{ display: "flex", fontSize: 15, fontWeight: 600, color: INK }}>
                {truncate(category.name, 22)}
                <span style={{ marginLeft: 6, fontWeight: 400 }}>{category.items.length}</span>
              </div>
              {category.items.slice(0, 2).map((item, index) => (
                <div
                  key={index}
                  style={{ display: "flex", alignItems: "center", marginTop: 6, fontSize: 13, color: INK }}
                >
                  <div style={{ width: 4, height: 4, borderRadius: 2, background: INK, marginRight: 8 }} />
                  {truncate(item, 30)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * The link preview image: blueprint-blue sheet with a grid, the white
 * ScopeBuddy wordmark and headline on the left, and a phone showing a scope
 * list on the right. Share links pass the project so the phone shows it.
 */
export function ShareCard({
  headline,
  subline,
  project,
}: {
  headline: string;
  subline: string;
  project?: { title: string; location: string; categories: Category[] };
}) {
  return (
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: BLUE,
        backgroundImage: `linear-gradient(${GRID} 1px, transparent 1px), linear-gradient(90deg, ${GRID} 1px, transparent 1px)`,
        backgroundSize: "40px 40px",
        overflow: "hidden",
        fontFamily: "Manrope, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: 700,
          padding: "0 0 0 72px",
        }}
      >
        <Logo width={420} color="#fff" />
        <div
          style={{
            marginTop: 40,
            fontSize: headline.length > 40 ? 46 : 54,
            fontWeight: 700,
            lineHeight: 1.1,
            color: "#fff",
          }}
        >
          {truncate(headline, 70)}
        </div>
        <div style={{ marginTop: 18, fontSize: 26, color: "#fff", opacity: 0.9 }}>
          {truncate(subline, 60)}
        </div>
      </div>
      <div style={{ display: "flex", flex: 1, justifyContent: "center" }}>
        <Phone
          title={project?.title ?? "Kitchen Remodel with Island"}
          location={project?.location ?? "Austin, TX"}
          categories={
            project && project.categories.length > 0 ? project.categories : SAMPLE_CATEGORIES
          }
        />
      </div>
    </div>
  );
}

type OgFont = { name: string; data: ArrayBuffer; weight: 400 | 600 | 700; style: "normal" };

let fontsPromise: Promise<OgFont[]> | null = null;

async function loadManrope(weight: 400 | 600 | 700): Promise<OgFont> {
  // Without a browser user agent, Google Fonts serves TrueType, which the
  // image renderer can read (it cannot read woff2).
  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=Manrope:wght@${weight}`
  ).then((response) => response.text());
  const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
  if (!url) throw new Error("Manrope font URL not found");
  const data = await fetch(url).then((response) => response.arrayBuffer());
  return { name: "Manrope", data, weight, style: "normal" };
}

/** Manrope for the preview images; falls back to the default font if it can't load. */
export function shareCardFonts(): Promise<OgFont[]> {
  fontsPromise ??= Promise.all([loadManrope(400), loadManrope(600), loadManrope(700)]).catch(
    () => {
      fontsPromise = null;
      return [];
    }
  );
  return fontsPromise;
}
