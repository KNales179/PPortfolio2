// ============================================================
// SITE ASSETS
// ============================================================
//
// The résumé is the file in public/: Nales_Ivhel_Resume.pdf.
// Replace that file to update it.
//
// Callers still pass `content`, from when the admin could upload
// a replacement. It is ignored now.
// ============================================================

const env = import.meta.env || {};

export const DEFAULT_RESUME_HREF = `${env.BASE_URL || "/"}Nales_Ivhel_Resume.pdf`;

export const resumeHref = () => DEFAULT_RESUME_HREF;
