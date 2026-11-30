import { useEffect } from "react";

import { usePortfolioContent } from "../content/usePortfolioContent";
import { resumeHref } from "../content/siteAssets";
import { trackInteraction, trackLink } from "../analytics/track";
import ContactBand from "../brand/ContactBand";
import RollText from "../brand/RollText";

// ============================================================
// CONTACT (spec §11): the contact band, then the form (inside
// the band), then the other ways to reach Ivhel
// ============================================================

function ContactPage() {
    const { content } = usePortfolioContent();

    useEffect(() => {
        trackInteraction("CONTACT_FORM_OPENED", "contact-page");
    }, []);

    return (
        <div className="ib-page cn">
            <ContactBand as="h1" source="contact-page" />

            <section className="h-sec" aria-labelledby="cn-elsewhere">
                <div className="ib-wrap">
                    <div className="ib-g12 h-split">
                        <h2 className="h-title" id="cn-elsewhere">Elsewhere</h2>
                        <div className="h-split-body">
                            <ul className="h-ruled">
                                {content.contactLinks.map((link) => (
                                    <li key={link.id}>
                                        <a
                                            className="h-row cn-link"
                                            href={link.href}
                                            target={link.external ? "_blank" : undefined}
                                            rel={link.external ? "noreferrer" : undefined}
                                            onClick={() => trackLink(link.href, link.label)}
                                        >
                                            <span className="k"><RollText>{link.label}</RollText></span>
                                            <span className="v">{link.value}</span>
                                        </a>
                                    </li>
                                ))}
                                <li>
                                    <a
                                        className="h-row cn-link"
                                        href={resumeHref()}
                                        download
                                        onClick={() => trackInteraction("RESUME_DOWNLOAD", "contact-page")}
                                    >
                                        <span className="k"><RollText>Résumé</RollText></span>
                                        <span className="v">Download the PDF</span>
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            <section className="h-sec" aria-labelledby="cn-open">
                <div className="ib-wrap">
                    <div className="ib-g12 h-split">
                        <h2 className="h-title" id="cn-open">Open to work</h2>
                        <div className="h-split-body">
                            <p className="ab-body">
                                I am open to junior developer opportunities, collaborations, freelance
                                work, and projects where I can contribute and continue growing as a
                                developer.
                            </p>
                            {content.text.contact?.photo && (
                                <figure className="cn-photo">
                                    <img
                                        src={content.text.contact.photo}
                                        alt="Ivhel on a summit, looking out over green mountains"
                                        loading="lazy"
                                    />
                                </figure>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default ContactPage;
