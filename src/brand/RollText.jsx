// ============================================================
// ROLL TEXT: on hover or focus of the link around it, the letters
// roll up one after another (13 ms apart) and violet copies take
// their place, the same as the nav labels. Screen readers get the
// plain text.
// ============================================================

function RollText({ children }) {
    const text = String(children ?? "");

    return (
        <span className="ib-roll">
            <span className="sr">{text}</span>
            <span className="ib-roll-l" aria-hidden="true">
                {[...text].map((letter, i) => (
                    <span key={i} style={{ "--i": i }}>{letter}</span>
                ))}
            </span>
        </span>
    );
}

export default RollText;
