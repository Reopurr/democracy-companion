import { useEffect, useState } from 'react';
import {
  Crosshair,
  HelpCircle,
  Keyboard,
  ScanText,
  Shield,
  Sparkles,
  TrendingUp,
  User,
  Warehouse,
  X,
} from 'lucide-react';
import { useProfiles } from '@/store/ProfileContext';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  const { isSniperUnlocked } = useProfiles();
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    setMounted(open);
  }, [open]);

  if (!open && !mounted) return null;
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#13181E] border border-[#FFE800]/70 chamfer-tr shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#263140] bg-[#0F141A]">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-[#FFE800]" />
            <h2
              id="help-modal-title"
              className="font-display text-[19px] font-bold tracking-wide text-[#FFE800]"
            >
              КАК ПОЛЬЗОВАТЬСЯ — КРАТКАЯ ПАМЯТКА
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть памятку"
            className="p-1 text-[#94A3B8] hover:text-[#FFE800] hd2-transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* One-screen compact cheat sheet */}
        <div className="p-4 sm:p-5 space-y-4">
          {/* Terminal Sections */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
              {isSniperUnlocked ? '4 раздела терминала' : '3 раздела терминала'}
            </div>
            <div
              className={`grid grid-cols-1 gap-2 ${
                isSniperUnlocked ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              }`}
            >
              {isSniperUnlocked && (
                <div className="bg-[#0B0E11] border border-[#263140] p-2.5 flex items-start gap-2.5">
                  <span className="hd2-keycap px-1.5 py-0.5 text-[11px] shrink-0 mt-0.5">
                    1
                  </span>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[14px] text-[#FFE800] flex items-center gap-1.5">
                      <Crosshair className="w-3.5 h-3.5" />
                      LOBBY SNIPER
                    </div>
                    <p className="text-[12px] text-[#CBD5E1] leading-snug mt-0.5">
                      Оценка лобби по OCR с карты галактики: время до финиша, XP/мин и риск вайпа.
                    </p>
                  </div>
                </div>
              )}

              <div className="bg-[#0B0E11] border border-[#263140] p-2.5 flex items-start gap-2.5">
                <span className="hd2-keycap px-1.5 py-0.5 text-[11px] shrink-0 mt-0.5">
                  {isSniperUnlocked ? '2' : '1'}
                </span>
                <div className="min-w-0">
                  <div
                    className={`font-display font-bold text-[14px] flex items-center gap-1.5 ${
                      isSniperUnlocked ? 'text-[#E6EDF3]' : 'text-[#FFE800]'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5 text-[#38BDF8]" />
                    LOADOUT
                  </div>
                  <p className="text-[12px] text-[#CBD5E1] leading-snug mt-0.5">
                    Сборка билда строго из открытых предметов профиля с учётом модулей корабля, синергий и альтернатив.
                  </p>
                </div>
              </div>

              <div className="bg-[#0B0E11] border border-[#263140] p-2.5 flex items-start gap-2.5">
                <span className="hd2-keycap px-1.5 py-0.5 text-[11px] shrink-0 mt-0.5">
                  {isSniperUnlocked ? '3' : '2'}
                </span>
                <div className="min-w-0">
                  <div className="font-display font-bold text-[14px] text-[#E6EDF3] flex items-center gap-1.5">
                    <Warehouse className="w-3.5 h-3.5 text-[#22C55E]" />
                    ARMORY
                  </div>
                  <p className="text-[12px] text-[#CBD5E1] leading-snug mt-0.5">
                    Учёт инвентаря: Варбонды, все стратагемы (синхронно) и 30 модулей корабля.
                  </p>
                </div>
              </div>

              <div className="bg-[#0B0E11] border border-[#263140] p-2.5 flex items-start gap-2.5">
                <span className="hd2-keycap px-1.5 py-0.5 text-[11px] shrink-0 mt-0.5">
                  {isSniperUnlocked ? '4' : '3'}
                </span>
                <div className="min-w-0">
                  <div className="font-display font-bold text-[14px] text-[#E6EDF3] flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-[#F59E0B]" />
                    ROADMAP
                  </div>
                  <p className="text-[12px] text-[#CBD5E1] leading-snug mt-0.5">
                    Персональный советник по трате SC на Варбонды, R на стратагемы и образцов на модули корабля.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Workflow row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {isSniperUnlocked ? (
              <div className="bg-[#0F141A] border-l-2 border-[#22C55E] p-3 space-y-1.5">
                <div className="font-display font-bold text-[14px] text-[#86EFAC]">
                  Как работает Lobby Sniper
                </div>
                <p className="text-[12px] text-[#CBD5E1] leading-relaxed">
                  Скопируйте OCR-текст <strong>1–3 лобби подряд</strong>, выберите сложность (6–10) и нажмите{' '}
                  <strong className="text-[#FFE800]">«Вставить и разобрать»</strong> (или <code className="font-mono text-[#E6EDF3]">Ctrl+V</code>).
                  Карточки отсортируются, лучший вариант получит метку <strong>BEST PICK</strong>.
                  Кнопка <strong>«Собрать билд →»</strong> перенесёт фракцию и тип миссии в LOADOUT — при возврате текст сохранится.
                </p>
              </div>
            ) : (
              <div className="bg-[#0F141A] border-l-2 border-[#22C55E] p-3 space-y-1.5">
                <div className="font-display font-bold text-[14px] text-[#86EFAC]">
                  Сборка билдов под отряд
                </div>
                <p className="text-[12px] text-[#CBD5E1] leading-relaxed">
                  Билдер балансирует <strong>4 роли</strong> (мелочь, средняя броня, анти-танк, спавнеры) и предлагает{' '}
                  <strong>альтернативы с весами</strong> — равноценные помечены знаком <code className="font-mono text-[#FFE800]">=</code>.
                  Модификатор <strong className="text-[#FFE800]">«Чего не хватает пати»</strong> перестраивает сборку под анти-танк или зачистку орды, а в блоке бустеров можно отметить уже занятые командой.
                </p>
              </div>
            )}

            <div className="bg-[#0F141A] border-l-2 border-[#38BDF8] p-3 space-y-1.5">
              <div className="font-display font-bold text-[14px] text-[#7DD3FC] flex items-center gap-1.5">
                <ScanText className="w-4 h-4" />
                Ресурсы и списание валюты
              </div>
              <p className="text-[12px] text-[#CBD5E1] leading-relaxed">
                Балансы в шапке редактируются кликом по числу или разом через{' '}
                <strong className="text-[#E6EDF3]">«Вставить HUD (OCR)»</strong>.
                Тумблер <strong className="text-[#FFE800]">«Списывать валюту»</strong>:{' '}
                <em>Выкл</em> — отмечайте уже купленное без изменения баланса;{' '}
                <em>Вкл</em> — новая покупка вычитает цену, снятие галочки возвращает обратно.
              </p>
            </div>
          </div>

          {/* Hotkeys & Profiles */}
          <div className="bg-[#0B0E11] border border-[#263140] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12px]">
            <div className="flex items-center gap-2 text-[#CBD5E1]">
              <Keyboard className="w-4 h-4 text-[#FFE800] shrink-0" />
              <span>
                Хоткеи: <span className="hd2-keycap px-1 py-0.5 text-[10px]">1</span>–
                <span className="hd2-keycap px-1 py-0.5 text-[10px]">
                  {isSniperUnlocked ? '4' : '3'}
                </span>{' '}
                переключение вкладок ·{' '}
                <span className="hd2-keycap px-1 py-0.5 text-[10px]">Esc</span> закрыть окно
              </span>
            </div>
            <div className="flex items-center gap-2 text-[#CBD5E1]">
              <User className="w-4 h-4 text-[#94A3B8] shrink-0" />
              <span>
                Профили: <strong className="text-[#E6EDF3]">Основной</strong> (ваш прогресс) и{' '}
                <strong className="text-[#FFE800] inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Песочница 100%
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-[#263140] bg-[#0F141A]">
          <span className="text-[11px] text-[#94A3B8]">
            Эту памятку можно открыть снова кнопкой <strong className="text-[#E6EDF3]">?</strong> в верхней шапке
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#FFE800] hover:bg-[#FFF04D] text-[#0B0E11] font-display font-bold text-[14px] tracking-wide chamfer-sm hd2-transition"
          >
            Понятно, к работе
          </button>
        </div>
      </div>
    </div>
  );
}
