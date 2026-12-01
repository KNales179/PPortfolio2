import { Link } from "react-router-dom";

import { usePortfolioContent } from "../content/usePortfolioContent";
import { resumeHref } from "../content/siteAssets";
import { trackInteraction } from "../analytics/track";

// ============================================================
// ABOUT (spec §11): a quiet reading page
// ============================================================
//
// The portrait stands on a bronze-tinted field with its head
// rising above it; the statement and story sit beside it. Then
// strengths, awards and hobbies as ruled rows.
// ============================================================

const PORTRAIT = `${import.meta.env.BASE_URL}Ivhel_Nales_3R.webp`;

const DownloadIcon = () => (
    <svg className="ico ico-down" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
);

function RuledSection({ id, title, rows, photo }) {
    if (!rows.length) {
        return null;
    }
    return (
        <section className="h-sec" aria-labelledby={id}>
            <div className="ib-wrap">
                <div className="ib-g12 h-split">
                    {photo ? (
                        <div className="h-split-side">
                            <h2 className="h-title" id={id}>{title}</h2>
                            <figure className="ab-side-photo">
                                <img src={photo.src} alt={photo.alt} loading="lazy" />
                            </figure>
                        </div>
                    ) : (
                        <h2 className="h-title" id={id}>{title}</h2>
                    )}
                    <div className="h-split-body">
                        <ul className="h-ruled">
                            {rows.map((row) => (
                                <li key={row.id}>
                                    <div className="h-row ab-row">
                                        <span className="k">
                                            {row.title}
                                            {row.sub && <span className="ab-sub">{row.sub}</span>}
                                        </span>
                                        <span className="v">{row.text}</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
}


function AboutPage() {
    const { content } = usePortfolioContent();
    const about = content.text.about || {};
    const name = content.text.hero?.name || "Ivhel Nales";

    return (
        <div className="ib-page">
            <section className="ab-hero" aria-labelledby="about-title">
                <div className="ib-wrap">
                    <div className="ib-g12 ab-hero-g">
                        <figure className="ab-polaroid">
                            <span className="ab-polaroid-tape" aria-hidden="true" />
                            <span className="ab-polaroid-photo">
                                <img src={PORTRAIT} alt={name} width="1050" height="1500" />
                            </span>
                            <figcaption>{name}</figcaption>
                        </figure>

                        <div className="ab-intro">
                            <h1 className="pg-title" id="about-title">About</h1>
                            {about.title && <p className="ab-statement">{about.title}</p>}
                            {about.description && <p className="ab-body">{about.description}</p>}
                            <div className="h-acts">
                                <a
                                    className="ib-btn"
                                    href={resumeHref()}
                                    download
                                    onClick={() => trackInteraction("RESUME_DOWNLOAD", "about")}
                                >
                                    Download résumé
                                    <DownloadIcon />
                                </a>
                                <Link className="ib-lnk" to="/contact">Say hi</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <RuledSection
                id="ab-strengths"
                title="Strengths"
                rows={content.strengths.map((item) => ({ id: item.id, title: item.title, text: item.description }))}
            />
            <RuledSection
                id="ab-awards"
                title="Awards"
                rows={content.awards.map((item) => ({ id: item.id, title: item.title, sub: item.category, text: item.description }))}
            />
            <RuledSection
                id="ab-hobbies"
                title="Hobbies"
                rows={content.hobbies.map((item) => ({ id: item.id, title: item.title, text: item.description }))}
                photo={about.hobbiesPhoto ? {
                    src: about.hobbiesPhoto,
                    alt: "Ivhel playing the ukulele against a violet backdrop",
                } : null}
            />
        </div>
    );
}

export default AboutPage;
