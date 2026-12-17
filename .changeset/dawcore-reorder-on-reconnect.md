---
'@dawcore/components': patch
---

`<daw-editor>` applies a page reorder of its `<daw-track>` children made while it was out of the page, or in the same task as the reparent, when it reconnects: the arrangement follows the DOM order, as the child observer does for a move it sees (#992).
