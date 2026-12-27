import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  EXT_MODULE_STORAGE_KEY,
  KONAMI_CODE_SEQUENCE,
  advanceKonamiSequence,
  findTabByHotkey,
  getVisibleTabs,
  resolveActiveTab,
} from '@/engine/secretGate';

describe('secretGate (Konami code & tab visibility)', () => {
  it('uses a neutral localStorage key', () => {
    assert.equal(EXT_MODULE_STORAGE_KEY, 'sd_ext_module');
    assert.ok(!/lobby|sniper/i.test(EXT_MODULE_STORAGE_KEY));
  });

  it('triggers on exact event.code sequence (layout-independent) and resets index to 0', () => {
    assert.deepEqual(KONAMI_CODE_SEQUENCE, [
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
      'KeyB',
      'KeyA',
    ]);

    let idx = 0;
    for (let i = 0; i < KONAMI_CODE_SEQUENCE.length - 1; i++) {
      const step = advanceKonamiSequence(idx, KONAMI_CODE_SEQUENCE[i]);
      assert.equal(step.triggered, false);
      assert.equal(step.nextIndex, i + 1);
      idx = step.nextIndex;
    }

    const finalStep = advanceKonamiSequence(idx, 'KeyA');
    assert.equal(finalStep.triggered, true);
    assert.equal(finalStep.nextIndex, 0);
  });

  it('does not trigger on Cyrillic or lowercase letter values instead of event.code', () => {
    let idx = 8; // waiting for KeyB
    assert.deepEqual(advanceKonamiSequence(idx, 'и'), {
      nextIndex: 0,
      triggered: false,
    });
    assert.deepEqual(advanceKonamiSequence(idx, 'b'), {
      nextIndex: 0,
      triggered: false,
    });
    idx = 9; // waiting for KeyA
    assert.deepEqual(advanceKonamiSequence(idx, 'ф'), {
      nextIndex: 0,
      triggered: false,
    });
    assert.deepEqual(advanceKonamiSequence(idx, 'a'), {
      nextIndex: 0,
      triggered: false,
    });
  });

  it('resets progress on wrong key and handles prefix fallback on ArrowUp', () => {
    // Wrong key in the middle resets to 0
    assert.deepEqual(advanceKonamiSequence(4, 'KeyX'), {
      nextIndex: 0,
      triggered: false,
    });

    // Wrong key that is ArrowUp starts a fresh sequence at index 1
    assert.deepEqual(advanceKonamiSequence(4, 'ArrowUp'), {
      nextIndex: 1,
      triggered: false,
    });

    // Third consecutive ArrowUp keeps index at 2 (suffix matches ArrowUp, ArrowUp)
    assert.deepEqual(advanceKonamiSequence(2, 'ArrowUp'), {
      nextIndex: 2,
      triggered: false,
    });

    // After reset, entering full sequence triggers cleanly
    let idx = advanceKonamiSequence(6, 'Space').nextIndex;
    assert.equal(idx, 0);
    let triggered = false;
    for (const code of KONAMI_CODE_SEQUENCE) {
      const step = advanceKonamiSequence(idx, code);
      idx = step.nextIndex;
      triggered = step.triggered;
    }
    assert.equal(triggered, true);
    assert.equal(idx, 0);
  });

  it('returns 3 tabs (1-3) without any lobby/sniper leak when locked', () => {
    const tabs = getVisibleTabs(false);
    assert.equal(tabs.length, 3);
    assert.deepEqual(
      tabs.map((t) => ({ id: t.id, hotkey: t.hotkey, labelEn: t.labelEn })),
      [
        { id: 'loadout', hotkey: '1', labelEn: 'LOADOUT' },
        { id: 'armory', hotkey: '2', labelEn: 'ARMORY' },
        { id: 'roadmap', hotkey: '3', labelEn: 'ROADMAP' },
      ]
    );
    for (const tab of tabs) {
      assert.ok(!/lobby|sniper|лобби|снайпер/i.test(tab.labelEn));
      assert.ok(!/lobby|sniper|лобби|снайпер/i.test(tab.labelRu));
    }
  });

  it('returns 4 tabs (1-4) with LOBBY SNIPER first when unlocked', () => {
    const tabs = getVisibleTabs(true);
    assert.equal(tabs.length, 4);
    assert.deepEqual(
      tabs.map((t) => ({ id: t.id, hotkey: t.hotkey, labelEn: t.labelEn })),
      [
        { id: 'lobby', hotkey: '1', labelEn: 'LOBBY SNIPER' },
        { id: 'loadout', hotkey: '2', labelEn: 'LOADOUT' },
        { id: 'armory', hotkey: '3', labelEn: 'ARMORY' },
        { id: 'roadmap', hotkey: '4', labelEn: 'ROADMAP' },
      ]
    );
  });

  it('maps hotkeys dynamically in both locked and unlocked modes', () => {
    assert.equal(findTabByHotkey('1', false)?.id, 'loadout');
    assert.equal(findTabByHotkey('2', false)?.id, 'armory');
    assert.equal(findTabByHotkey('3', false)?.id, 'roadmap');
    assert.equal(findTabByHotkey('4', false), undefined);

    assert.equal(findTabByHotkey('1', true)?.id, 'lobby');
    assert.equal(findTabByHotkey('2', true)?.id, 'loadout');
    assert.equal(findTabByHotkey('3', true)?.id, 'armory');
    assert.equal(findTabByHotkey('4', true)?.id, 'roadmap');
  });

  it('forces lobby tab back to loadout when locked', () => {
    assert.equal(resolveActiveTab('lobby', false), 'loadout');
    assert.equal(resolveActiveTab('loadout', false), 'loadout');
    assert.equal(resolveActiveTab('armory', false), 'armory');
    assert.equal(resolveActiveTab('roadmap', false), 'roadmap');

    assert.equal(resolveActiveTab('lobby', true), 'lobby');
    assert.equal(resolveActiveTab('loadout', true), 'loadout');
  });
});
