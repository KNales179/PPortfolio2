import { useState } from "react";

import { usePortfolioContent } from "../content/usePortfolioContent";
import { trackLink } from "../analytics/track";
import FadeImg from "../brand/FadeImg";
import PageHead from "../brand/PageHead";
import Sheet from "../brand/Sheet";

// ============================================================
// CERTIFICATES (spec §11)
// ============================================================
//
// Each certificate is an openable object, so it gets a frame:
// a framed document you can open full size, with its title,
// issuer and a link to verify it with the issuer.
// ============================================================

const VerifyLink = ({ certificate }) =>
    certificate.verifyUrl ? (
        <a
            className="ib-lnk"
            href={certificate.verifyUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackLink(certificate.verifyUrl, `Verify ${certificate.title}`)}
        >
            Verify with {certificate.issuer || "the issuer"}
        </a>
    ) : null;


function CertificatesPage() {
    const { content } = usePortfolioContent();
    const certificates = content.certificates;
    const [openCertificate, setOpenCertificate] = useState(null);

    return (
        <div className="ib-page">
            <PageHead
                title="Certificates"
                note="Courses and credentials, each one checkable with the organisation that issued it."
            />

            <section className="h-sec ct-sec" aria-label="Certificates">
                <div className="ib-wrap">
                    <div className="ib-g12 ct-grid">
                        {certificates.map((certificate, index) => (
                            <figure key={certificate.id} className="ct-item">
                                <button
                                    type="button"
                                    className="ib-obj ct-frame"
                                    data-tag="View"
                                    onClick={() => setOpenCertificate(certificate)}
                                    aria-label={`View the ${certificate.title} certificate`}
                                >
                                    {certificate.image && <FadeImg src={certificate.image} eager={index < 2} />}
                                </button>
                                <figcaption className="ib-cap">
                                    <b>{certificate.title}</b>
                                    {certificate.issuer && <span>{certificate.issuer}</span>}
                                    <span className="ct-verify"><VerifyLink certificate={certificate} /></span>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </div>
            </section>

            {openCertificate && (
                <Sheet
                    labelledBy="ct-view-title"
                    onClose={() => setOpenCertificate(null)}
                    className="ib-page ct-view"
                >
                    <div className="ib-wrap">
                        <div className="ct-view-head">
                            <h2 id="ct-view-title">{openCertificate.title}</h2>
                            {openCertificate.issuer && <p>{openCertificate.issuer}</p>}
                            <VerifyLink certificate={openCertificate} />
                        </div>
                        {openCertificate.image && (
                            <img
                                className="ct-view-img"
                                src={openCertificate.image}
                                alt={`${openCertificate.title} certificate from ${openCertificate.issuer || "the issuer"}`}
                            />
                        )}
                    </div>
                </Sheet>
            )}
        </div>
    );
}

export default CertificatesPage;
