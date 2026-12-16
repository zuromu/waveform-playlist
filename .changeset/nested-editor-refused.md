---
'@dawcore/components': patch
---

A `<daw-editor>` nested inside another `<daw-editor>` is refused (#1226): the outer editor ignores the nested editor's subtree, so its `<daw-track>`, `<daw-clip>` and `<daw-annotation-track>` elements are registered by the nested editor alone instead of by both. The nested editor keeps working as the editor of its own subtree, a track moved into it leaves the outer one and one moved out enters it, and the outer editor warns once per nested editor.
