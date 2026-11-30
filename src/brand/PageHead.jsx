// ============================================================
// PAGE HEAD: the quiet Swiss header every inner page opens with
// ============================================================
//
// The title takes the left eight columns; a short note hangs in
// the right four. Anything passed as children sits under the
// note (counts, actions).
// ============================================================

function PageHead({ title, note, children }) {
    return (
        <header className="pg-head">
            <div className="ib-wrap">
                <div className="ib-g12 pg-head-g">
                    <h1 className="pg-title">{title}</h1>
                    {(note || children) && (
                        <div className="pg-side">
                            {note && <p className="pg-note">{note}</p>}
                            {children}
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

export default PageHead;
