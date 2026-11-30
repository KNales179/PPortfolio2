import { usePreset } from "./PresetContext";
import StyleView from "./StyleView";


// ============================================================
// PresetOr
// ============================================================
//
// Route-level switch: a public page through the applied Play
// style, or its own default page.
//
//   <Route path="/projects" element={
//       <PresetOr page="projects" fallback={<Projects />} />
//   } />
// ============================================================

function PresetOr({ page, fallback }) {
    const { livePreset } = usePreset();

    if (!livePreset) {
        return fallback;
    }

    return <StyleView styleId={livePreset.id} page={page} />;
}

export default PresetOr;
