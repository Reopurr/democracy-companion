import { useCallback, useEffect, useRef, useState } from 'react';
import { HelpModal } from '@/components/hud/HelpModal';
import { HudOcrModal } from '@/components/hud/HudOcrModal';
import { SettingsModal } from '@/components/hud/SettingsModal';
import { TopHudBar } from '@/components/hud/TopHudBar';
import { ArmoryShell } from '@/components/tabs/ArmoryShell';
import { LoadoutShell } from '@/components/tabs/LoadoutShell';
import { LobbySniperShell } from '@/components/tabs/LobbySniperShell';
import { RoadmapShell } from '@/components/tabs/RoadmapShell';
import { HELP_MODAL_SEEN_KEY } from '@/data/constants';
import {
  advanceKonamiSequence,
  findTabByHotkey,
  resolveActiveTab,
} from '@/engine/secretGate';
import { ProfileProvider, useProfiles } from '@/store/ProfileContext';

function readHasSeenHelp(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(HELP_MODAL_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

function markHelpSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HELP_MODAL_SEEN_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target.isContentEditable
  );
}

interface ExtToastState {
  id: number;
  unlocked: boolean;
}

function TerminalShell() {
  const { state, isSniperUnlocked, toggleSniperUnlocked, setActiveTab } =
    useProfiles();
  const [hudOcrOpen, setHudOcrOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(() => !readHasSeenHelp());
  const [extToast, setExtToast] = useState<ExtToastState | null>(null);
  const konamiIndexRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const effectiveActiveTab = resolveActiveTab(
    state.settings.activeTab,
    isSniperUnlocked
  );

  const closeHelp = useCallback(() => {
    markHelpSeen();
    setHelpOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHudOcrOpen(false);
        setSettingsOpen(false);
        if (helpOpen) {
          closeHelp();
        }
        return;
      }

      if (
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey &&
        !event.repeat &&
        !isTypingTarget(event.target)
      ) {
        const step = advanceKonamiSequence(konamiIndexRef.current, event.code);
        konamiIndexRef.current = step.nextIndex;
        if (step.triggered) {
          event.preventDefault();
          const nextUnlocked = toggleSniperUnlocked();
          setHudOcrOpen(false);
          setSettingsOpen(false);
          if (helpOpen) {
            closeHelp();
          }
          setExtToast({ id: Date.now(), unlocked: nextUnlocked });
          if (toastTimerRef.current !== null) {
            window.clearTimeout(toastTimerRef.current);
          }
          toastTimerRef.current = window.setTimeout(() => {
            setExtToast(null);
            toastTimerRef.current = null;
          }, 3000);
          return;
        }
      }

      if (
        hudOcrOpen ||
        settingsOpen ||
        helpOpen ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        isTypingTarget(event.target)
      ) {
        return;
      }

      const tabMatch = findTabByHotkey(event.key, isSniperUnlocked);
      if (tabMatch) {
        event.preventDefault();
        setActiveTab(tabMatch.id);
        return;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hudOcrOpen,
    settingsOpen,
    helpOpen,
    closeHelp,
    isSniperUnlocked,
    toggleSniperUnlocked,
    setActiveTab,
  ]);

  return (
    <div className="min-h-screen tactical-grid-bg flex flex-col">
      <div className="crt-scanlines" aria-hidden="true" />

      <TopHudBar
        onOpenHudOcr={() => setHudOcrOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <main className="flex-1 pb-8">
        {isSniperUnlocked && effectiveActiveTab === 'lobby' && (
          <LobbySniperShell />
        )}
        {effectiveActiveTab === 'loadout' && <LoadoutShell />}
        {effectiveActiveTab === 'armory' && <ArmoryShell />}
        {effectiveActiveTab === 'roadmap' && <RoadmapShell />}
      </main>

      <HudOcrModal open={hudOcrOpen} onClose={() => setHudOcrOpen(false)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <HelpModal open={helpOpen} onClose={closeHelp} />

      {extToast && (
        <div
          key={extToast.id}
          role="status"
          aria-live="polite"
          className={`fixed bottom-4 right-4 z-50 px-4 py-2.5 bg-[#13181E] border shadow-2xl chamfer-tr ${
            extToast.unlocked
              ? 'border-[#FFE800] text-[#FFE800]'
              : 'border-[#374659] text-[#E6EDF3]'
          }`}
        >
          <div className="font-display font-bold text-[13px] tracking-wide">
            {extToast.unlocked
              ? 'Расширенный модуль активирован'
              : 'Расширенный модуль скрыт'}
          </div>
          <div className="text-[11px] text-[#94A3B8] mt-0.5">
            {extToast.unlocked
              ? 'Открыта дополнительная вкладка терминала'
              : 'Возврат в LOADOUT'}
          </div>
        </div>
      )}
    </div>
  );
}

export function App() {
  return (
    <ProfileProvider>
      <TerminalShell />
    </ProfileProvider>
  );
}

export default App;
