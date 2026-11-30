import { useEffect, useState } from "react";

import { getPublicAnalytics } from "../services/publicAnalyticsApi";

// ============================================================
// IN NUMBERS (quiet): the live public numbers, set in Martian
// Mono because they're data. Renders nothing without data.
// ============================================================

const format = new Intl.NumberFormat("en");


function HomeInsights() {
    const [data, setData] = useState(null);

    useEffect(() => {
        let cancelled = false;
        getPublicAnalytics()
            .then((result) => {
                if (!cancelled) setData(result);
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    const totals = data?.totals;
    if (!totals || !(totals.pageViews > 0)) {
        return null;
    }

    const rows = [
        ["Visitors", totals.visitors],
        ["Page views", totals.pageViews],
        ["Interactions", totals.interactions],
        ["Projects opened", data.activity?.projectsOpened],
    ].filter(([, value]) => Number.isFinite(value));

    return (
        <section className="h-sec" aria-labelledby="numbers-title">
            <div className="ib-wrap">
                <div className="ib-g12 h-split">
                    <h2 className="h-title" id="numbers-title">In numbers</h2>
                    <div className="h-split-body">
                        <p className="h-note">
                            Anonymous, aggregated activity over the last {data.windowDays || 30} days.
                        </p>
                        <ul className="h-ruled">
                            {rows.map(([label, value]) => (
                                <li key={label}>
                                    <div className="h-row">
                                        <span className="k">{label}</span>
                                        <span className="h-num">{format.format(value)}</span>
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

export default HomeInsights;
