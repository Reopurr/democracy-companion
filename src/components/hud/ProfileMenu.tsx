import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useProfiles } from '@/store/ProfileContext';

export function ProfileMenu() {
  const {
    state,
    activeProfile,
    selectProfile,
    createProfile,
    renameProfile,
    duplicateProfile,
    deleteProfile,
  } = useProfiles();

  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setCreating(false);
        setEditingId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const userProfileCount = state.profiles.filter((p) => !p.isBuiltIn).length;

  const handleCreate = () => {
    if (!newName.trim()) return;
    createProfile(newName.trim());
    setNewName('');
    setCreating(false);
  };

  const handleCommitRename = () => {
    if (editingId && editDraft.trim()) {
      renameProfile(editingId, editDraft.trim());
    }
    setEditingId(null);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 px-2 py-1.5 border text-[12px] sm:text-[13px] font-medium hd2-transition max-w-[175px] sm:max-w-[205px] ${
          activeProfile.isBuiltIn
            ? 'bg-[#1D1B10] border-[#FFE800]/70 text-[#FFE800]'
            : 'bg-[#13181E] border-[#263140] text-[#E6EDF3] hover:border-[#475569]'
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {activeProfile.isBuiltIn ? (
          <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#FFE800]" />
        ) : (
          <User className="w-3.5 h-3.5 shrink-0 text-[#94A3B8]" />
        )}
        <span className="truncate">{activeProfile.name}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-[#94A3B8] hd2-transition ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-80 bg-[#13181E] border border-[#374659] shadow-2xl z-50">
          <div className="px-3 py-2 border-b border-[#263140] flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#94A3B8]">
              Профили терминала
            </span>
            <button
              type="button"
              onClick={() => setCreating((v) => !v)}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FFE800] hover:text-[#FFF266]"
            >
              <Plus className="w-3.5 h-3.5" />
              Новый
            </button>
          </div>

          {creating && (
            <div className="p-2.5 border-b border-[#263140] bg-[#0F1318] flex items-center gap-2">
              <input
                type="text"
                autoFocus
                placeholder="Название профиля..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreate();
                  if (e.key === 'Escape') setCreating(false);
                }}
                className="flex-1 bg-[#13181E] border border-[#374659] focus:border-[#FFE800] px-2 py-1 text-[13px] text-[#E6EDF3] outline-none"
              />
              <button
                type="button"
                onClick={handleCreate}
                disabled={!newName.trim()}
                className="px-2.5 py-1 bg-[#FFE800] text-[#0B0E11] text-[12px] font-bold disabled:opacity-40"
              >
                Создать
              </button>
            </div>
          )}

          <ul className="max-h-64 overflow-y-auto divide-y divide-[#1E2733]" role="listbox">
            {state.profiles.map((profile) => {
              const isActive = profile.id === activeProfile.id;
              const isEditing = editingId === profile.id;
              const canDelete = !profile.isBuiltIn && userProfileCount > 1;

              return (
                <li
                  key={profile.id}
                  className={`flex items-center gap-1.5 px-2.5 py-2 hd2-transition ${
                    isActive ? 'bg-[#1B222C]' : 'hover:bg-[#171E26]'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCommitRename();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="flex-1 bg-[#0B0E11] border border-[#FFE800] px-2 py-0.5 text-[13px] text-[#E6EDF3] outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCommitRename}
                        className="p-1 text-[#22C55E] hover:bg-[#0B0E11]"
                        aria-label="Сохранить имя"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          selectProfile(profile.id);
                          setOpen(false);
                        }}
                        className="flex-1 min-w-0 text-left flex items-center gap-2"
                      >
                        {profile.isBuiltIn ? (
                          <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#FFE800]" />
                        ) : (
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isActive ? 'bg-[#22C55E]' : 'bg-[#475569]'
                            }`}
                          />
                        )}
                        <span className="flex flex-col min-w-0">
                          <span
                            className={`text-[13px] truncate ${
                              isActive
                                ? 'font-semibold text-[#FFE800]'
                                : 'text-[#E6EDF3]'
                            }`}
                          >
                            {profile.name}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                            Ур. {profile.resources.level} ·{' '}
                            {profile.resources.requisition.toLocaleString('ru-RU')} R ·{' '}
                            {profile.resources.superCredits.toLocaleString('ru-RU')} SC
                          </span>
                        </span>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {!profile.isBuiltIn && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(profile.id);
                              setEditDraft(profile.name);
                            }}
                            title="Переименовать"
                            aria-label="Переименовать профиль"
                            className="p-1.5 text-[#94A3B8] hover:text-[#FFE800]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => duplicateProfile(profile.id)}
                          title="Дублировать"
                          aria-label="Дублировать профиль"
                          className="p-1.5 text-[#94A3B8] hover:text-[#38BDF8]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => deleteProfile(profile.id)}
                            title="Удалить"
                            aria-label="Удалить профиль"
                            className="p-1.5 text-[#94A3B8] hover:text-[#EF4444]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
