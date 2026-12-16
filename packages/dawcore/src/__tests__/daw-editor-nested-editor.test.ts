/**
 * A <daw-editor> inside another <daw-editor> is not allowed (#1226): the outer
 * editor refuses the nested editor's subtree, so a <daw-track> inside it is
 * registered by the nested editor only, with one warning.
 *
 * happy-dom has no `moveBefore`: the moves here use appendChild, which runs the
 * same registration paths (#848).
 */
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { makeFakeAdapter, mountEditor, tick } from './helpers/editor-harness';

beforeAll(async () => {
  await import('../elements/daw-editor');
  await import('../elements/daw-track');
  await import('../elements/daw-clip');
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const TRACK = (id: string) =>
  `<daw-track id="${id}" name="${id.toUpperCase()}" kind="midi"></daw-track>`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const names = (editor: Any): string[] => editor.tracks.map((t: Any) => t.name);

const warnings = (warn: Any): string[] => warn.mock.calls.map((c: Any[]) => String(c[0]));

describe('a nested <daw-editor>', () => {
  it('is refused: its <daw-track> belongs to it alone, with one warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const outer = await mountEditor({ html: TRACK('outer') });
    const inner = await mountEditor({ parent: outer, html: TRACK('inner') });
    expect(names(outer)).toEqual(['OUTER']);
    expect(names(inner)).toEqual(['INNER']);
    const nested = warnings(warn).filter((m) => m.includes('cannot be nested'));
    expect(nested).toEqual([
      "[dawcore] daw-editor: a <daw-editor> cannot be nested inside another <daw-editor>; the nested editor's content is ignored by the outer one",
    ]);
  });

  it('nested markup present when the outer connects: the outer registers none of it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const outer = await mountEditor({
      html: TRACK('outer') + `<daw-editor id="inner">${TRACK('inner')}</daw-editor>`,
    });
    const inner = outer.querySelector('#inner') as Any;
    inner.adapter = makeFakeAdapter().adapter;
    await tick(3);
    expect(names(outer)).toEqual(['OUTER']);
    expect(names(inner)).toEqual(['INNER']);
    expect(warnings(warn).filter((m) => m.includes('cannot be nested'))).toHaveLength(1);
  });

  it('a <daw-track> moved into it leaves the outer editor', async () => {
    const outer = await mountEditor({ html: TRACK('outer') });
    const inner = await mountEditor({ parent: outer });
    const trackEl = outer.querySelector('#outer') as Any;
    inner.appendChild(trackEl);
    await tick(3);
    expect(names(outer)).toEqual([]);
    expect(names(inner)).toEqual(['OUTER']);
  });

  it('a <daw-track> moved out of it enters the outer editor', async () => {
    const outer = await mountEditor();
    const inner = await mountEditor({ parent: outer, html: TRACK('inner') });
    const trackEl = inner.querySelector('#inner') as Any;
    outer.appendChild(trackEl);
    await tick(3);
    expect(names(inner)).toEqual([]);
    expect(names(outer)).toEqual(['INNER']);
  });
});
