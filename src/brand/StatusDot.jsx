import { STATUS_LABEL, statusKey } from "./projectStatus";

// ============================================================
// STATUS DOT: where a project stands, at a glance
// ============================================================
//
// Shapes differ, not only colours, so it reads without colour too:
//   Finished      a solid bronze dot (the bell's clapper)
//   In progress   a violet dot with a ring pulsing out of it (still ringing)
//   Planned       a hollow ring (drawn, not built yet)
// Without its label (withLabel false) the dot is decoration and
// hidden from screen readers, so the text beside it has to name
// the status.
// ============================================================

function StatusDot({ status, withLabel = true, className = "", ...rest }) {
    const key = statusKey(status);

    return (
        <span
            className={`ib-status ib-status--${key} ${className}`.trim()}
            aria-hidden={withLabel ? undefined : true}
            {...rest}
        >
            <i aria-hidden="true" />
            {withLabel && <span className="ib-status-label">{STATUS_LABEL[key]}</span>}
        </span>
    );
}

export default StatusDot;
