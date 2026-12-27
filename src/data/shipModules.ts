import type { ShipModule, ShipModuleDepartmentId } from '@/types';

export const SHIP_MODULES: ShipModule[] = [
  // =========================================================================
  // 1. Patriotic Administration Centre (Support Weapons & Backpacks)
  // =========================================================================
  {
    id: 'patriotic-t1',
    department: 'patriotic',
    tier: 1,
    nameEn: 'Donation Access License',
    nameRu: 'Лицензия на доступ к пожертвованиям',
    cost: { commonSamples: 60 },
    priorityTier: 'S',
    effectRu: 'Оружие поддержки высаживается с полным боезапасом.',
    affectsTag: 'support_weapon',
  },
  {
    id: 'patriotic-t2',
    department: 'patriotic',
    tier: 2,
    nameEn: 'Streamlined Request Process',
    nameRu: 'Упрощённый процесс запроса',
    cost: { commonSamples: 80, rareSamples: 40 },
    priorityTier: 'A',
    effectRu: '−10% к перезарядке стратагем оружия поддержки.',
    affectsTag: 'support_weapon',
  },
  {
    id: 'patriotic-t3',
    department: 'patriotic',
    tier: 3,
    nameEn: 'Hand Carts',
    nameRu: 'Ручные тележки',
    cost: { commonSamples: 80, rareSamples: 60, superSamples: 5 },
    priorityTier: 'A',
    effectRu: '−10% к перезарядке стратагем рюкзаков.',
    affectsTag: 'backpack',
  },
  {
    id: 'patriotic-t4',
    department: 'patriotic',
    tier: 4,
    nameEn: 'Superior Packing Methodology',
    nameRu: 'Улучшенная методика упаковки',
    cost: {
      commonSamples: 150,
      rareSamples: 150,
      superSamples: 15,
      requisition: 20000,
    },
    priorityTier: 'A',
    effectRu: 'Ящики снабжения полностью восполняют боезапас оружия поддержки.',
    affectsTag: 'support_weapon',
  },
  {
    id: 'patriotic-t5',
    department: 'patriotic',
    tier: 5,
    nameEn: 'Payroll Management System',
    nameRu: 'Система расчёта зарплаты',
    cost: {
      commonSamples: 200,
      rareSamples: 200,
      superSamples: 20,
      requisition: 30000,
    },
    priorityTier: 'B',
    effectRu: '−10% к времени перезарядки оружия поддержки.',
    affectsTag: 'support_weapon',
  },

  // =========================================================================
  // 2. Orbital Cannons (Orbital Strikes & Barrages)
  // =========================================================================
  {
    id: 'orbital-t1',
    department: 'orbital',
    tier: 1,
    nameEn: 'Exploding Shrapnel',
    nameRu: 'Разрывная шрапнель',
    cost: { commonSamples: 100 },
    priorityTier: 'A',
    effectRu: 'Снижает падение урона от центра взрыва орбитальных ударов.',
    affectsTag: 'orbital',
  },
  {
    id: 'orbital-t2',
    department: 'orbital',
    tier: 2,
    nameEn: 'More Guns',
    nameRu: 'Больше орудий',
    cost: { commonSamples: 80, rareSamples: 60 },
    priorityTier: 'A',
    effectRu: '+1 залп для орбитальных залповых обстрелов (120mm, 380mm, Walking, Gatling).',
    affectsTag: 'orbital',
  },
  {
    id: 'orbital-t3',
    department: 'orbital',
    tier: 3,
    nameEn: 'Zero-G Breech Loading',
    nameRu: 'Заряжание в невесомости',
    cost: { commonSamples: 80, rareSamples: 80, superSamples: 10 },
    priorityTier: 'A',
    effectRu: '−10% к перезарядке орбитальных стратагем.',
    affectsTag: 'orbital',
  },
  {
    id: 'orbital-t4',
    department: 'orbital',
    tier: 4,
    nameEn: 'Atmospheric Monitoring',
    nameRu: 'Атмосферный мониторинг',
    cost: {
      commonSamples: 200,
      rareSamples: 150,
      superSamples: 15,
      requisition: 25000,
    },
    priorityTier: 'B',
    effectRu: '−15% к разбросу орбитальных фугасных обстрелов.',
    affectsTag: 'orbital',
  },
  {
    id: 'orbital-t5',
    department: 'orbital',
    tier: 5,
    nameEn: 'High-Density Explosives',
    nameRu: 'Взрывчатка высокой плотности',
    cost: {
      commonSamples: 250,
      rareSamples: 200,
      superSamples: 20,
      requisition: 35000,
    },
    priorityTier: 'C',
    effectRu: '+10% к радиусу поражения орбитальных взрывов.',
    affectsTag: 'orbital',
  },

  // =========================================================================
  // 3. Hangar (Eagle Air Support)
  // =========================================================================
  {
    id: 'hangar-t1',
    department: 'hangar',
    tier: 1,
    nameEn: 'Liquid-Ventilated Cockpit',
    nameRu: 'Кабина с жидкостным охлаждением',
    cost: { commonSamples: 80 },
    priorityTier: 'S',
    effectRu: '−50% к задержке между вылетами Орла.',
    affectsTag: 'eagle',
  },
  {
    id: 'hangar-t2',
    department: 'hangar',
    tier: 2,
    nameEn: 'Pit Crew Hazard Pay',
    nameRu: 'Надбавка техбригаде за риск',
    cost: { commonSamples: 80, rareSamples: 40 },
    priorityTier: 'S',
    effectRu: '−20% к времени перевооружения Орла (Rearm).',
    affectsTag: 'eagle',
  },
  {
    id: 'hangar-t3',
    department: 'hangar',
    tier: 3,
    nameEn: 'Expanded Weapons Bay',
    nameRu: 'Расширенный оружейный отсек',
    cost: { commonSamples: 80, rareSamples: 80, superSamples: 10 },
    priorityTier: 'S',
    effectRu: '+1 применение всех стратагем Орла до перевооружения (критично для 500kg).',
    affectsTag: 'eagle',
  },
  {
    id: 'hangar-t4',
    department: 'hangar',
    tier: 4,
    nameEn: 'XXL Weapons Bay',
    nameRu: 'Сверхбольшой оружейный отсек',
    cost: {
      commonSamples: 150,
      rareSamples: 150,
      superSamples: 15,
      requisition: 25000,
    },
    priorityTier: 'A',
    effectRu: '+1 дополнительная бомба при сбросе у бомбовых ударов Орла.',
    affectsTag: 'eagle',
  },
  {
    id: 'hangar-t5',
    department: 'hangar',
    tier: 5,
    nameEn: 'Advanced Crew Training',
    nameRu: 'Продвинутая подготовка экипажа',
    cost: {
      commonSamples: 200,
      rareSamples: 250,
      superSamples: 25,
      requisition: 30000,
    },
    priorityTier: 'B',
    effectRu: '−10% к времени ручного перевооружения Орла, если остались заряды.',
    affectsTag: 'eagle',
  },

  // =========================================================================
  // 4. Bridge (Targeting, Radar, Fire, Global Cooldown)
  // =========================================================================
  {
    id: 'bridge-t1',
    department: 'bridge',
    tier: 1,
    nameEn: 'Targeting Software Upgrade',
    nameRu: 'Обновление ПО наведения',
    cost: { commonSamples: 60 },
    priorityTier: 'S',
    effectRu: '−1 сек к времени вызова орбитальных стратагем.',
    affectsTag: 'orbital',
  },
  {
    id: 'bridge-t2',
    department: 'bridge',
    tier: 2,
    nameEn: 'Nuclear Radar',
    nameRu: 'Ядерный радар',
    cost: { commonSamples: 80, rareSamples: 40 },
    priorityTier: 'B',
    effectRu: '+50 м к радиусу обнаружения врагов на радаре.',
  },
  {
    id: 'bridge-t3',
    department: 'bridge',
    tier: 3,
    nameEn: 'Power Steering',
    nameRu: 'Усилитель руля',
    cost: { commonSamples: 80, rareSamples: 80, superSamples: 10 },
    priorityTier: 'A',
    effectRu: 'Значительно улучшает управляемость адской капсулы при высадке.',
  },
  {
    id: 'bridge-t4',
    department: 'bridge',
    tier: 4,
    nameEn: 'Enhanced Combustion',
    nameRu: 'Улучшенное горение',
    cost: {
      commonSamples: 200,
      rareSamples: 150,
      superSamples: 15,
      requisition: 25000,
    },
    priorityTier: 'B',
    effectRu: '+25% к урону от огня у стратагем (Огнемёт, Напалм, Зажигательные мины).',
  },
  {
    id: 'bridge-t5',
    department: 'bridge',
    tier: 5,
    nameEn: 'Morale Augmentation',
    nameRu: 'Усиление боевого духа',
    cost: {
      commonSamples: 250,
      rareSamples: 200,
      superSamples: 20,
      requisition: 35000,
    },
    priorityTier: 'B',
    effectRu: '−5% к перезарядке абсолютно всех стратагем.',
  },

  // =========================================================================
  // 5. Engineering Bay (Emplacements, Mines, Arc, Call-in)
  // =========================================================================
  {
    id: 'engineering-t1',
    department: 'engineering',
    tier: 1,
    nameEn: 'Synthetic Supplementation',
    nameRu: 'Синтетические добавки',
    cost: { commonSamples: 60, rareSamples: 10 },
    priorityTier: 'B',
    effectRu: '−10% к перезарядке турелей, мин и укреплений.',
  },
  {
    id: 'engineering-t2',
    department: 'engineering',
    tier: 2,
    nameEn: 'Advanced Construction',
    nameRu: 'Продвинутая конструкция',
    cost: { commonSamples: 80, rareSamples: 60, superSamples: 5 },
    priorityTier: 'B',
    effectRu: '+50% к прочности турелей и укреплений.',
    affectsTag: 'sentry',
  },
  {
    id: 'engineering-t3',
    department: 'engineering',
    tier: 3,
    nameEn: 'Rapid Launch System',
    nameRu: 'Система быстрого запуска',
    cost: { commonSamples: 80, rareSamples: 80, superSamples: 10 },
    priorityTier: 'A',
    effectRu: 'Убирает задержку вызова (0 сек) для турелей и укреплений.',
    affectsTag: 'sentry',
  },
  {
    id: 'engineering-t4',
    department: 'engineering',
    tier: 4,
    nameEn: 'Circuit Expansion',
    nameRu: 'Расширение цепи',
    cost: {
      commonSamples: 200,
      rareSamples: 150,
      superSamples: 20,
      requisition: 20000,
    },
    priorityTier: 'A',
    effectRu: '+1 дополнительная дуга для дугового оружия (Arc Thrower, Tesla Tower).',
  },
  {
    id: 'engineering-t5',
    department: 'engineering',
    tier: 5,
    nameEn: 'Streamlined Launch Process',
    nameRu: 'Упрощённый процесс запуска',
    cost: {
      commonSamples: 250,
      rareSamples: 200,
      superSamples: 25,
      requisition: 30000,
    },
    priorityTier: 'C',
    effectRu: 'Мгновенный вызов оружия поддержки и рюкзаков.',
    affectsTag: 'support_weapon',
  },

  // =========================================================================
  // 6. Robotics Workshop (Sentries & Automated Defenses)
  // =========================================================================
  {
    id: 'robotics-t1',
    department: 'robotics',
    tier: 1,
    nameEn: 'Dynamic Tracking',
    nameRu: 'Динамическое слежение',
    cost: { commonSamples: 60, rareSamples: 20 },
    priorityTier: 'S',
    effectRu: 'Уменьшает время развёртывания турелей.',
    affectsTag: 'sentry',
  },
  {
    id: 'robotics-t2',
    department: 'robotics',
    tier: 2,
    nameEn: 'Shock Absorption Gel',
    nameRu: 'Амортизирующий гель',
    cost: { commonSamples: 80, rareSamples: 40, superSamples: 5 },
    priorityTier: 'S',
    effectRu: '+50% к боезапасу всех турелей.',
    affectsTag: 'sentry',
  },
  {
    id: 'robotics-t3',
    department: 'robotics',
    tier: 3,
    nameEn: 'High-Quality Lubricant',
    nameRu: 'Высококачественная смазка',
    cost: { commonSamples: 80, rareSamples: 80, superSamples: 10 },
    priorityTier: 'S',
    effectRu: 'Турели поворачиваются на новую цель в 2 раза быстрее.',
    affectsTag: 'sentry',
  },
  {
    id: 'robotics-t4',
    department: 'robotics',
    tier: 4,
    nameEn: 'Blast Absorption',
    nameRu: 'Поглощение взрывной волны',
    cost: {
      commonSamples: 150,
      rareSamples: 150,
      superSamples: 20,
      requisition: 25000,
    },
    priorityTier: 'B',
    effectRu: '−50% к урону по турелям от взрывов.',
    affectsTag: 'sentry',
  },
  {
    id: 'robotics-t5',
    department: 'robotics',
    tier: 5,
    nameEn: 'Cross-Platform Compatibility',
    nameRu: 'Кроссплатформенная совместимость',
    cost: {
      commonSamples: 250,
      rareSamples: 200,
      superSamples: 30,
      requisition: 35000,
    },
    priorityTier: 'C',
    effectRu: 'Миномётные турели фокусируют огонь по помеченной (Ping) цели.',
    affectsTag: 'sentry',
  },
];

export const SHIP_MODULE_BY_ID: Record<string, ShipModule> = Object.fromEntries(
  SHIP_MODULES.map((m) => [m.id, m])
);

export const SHIP_MODULES_BY_DEPT: Record<ShipModuleDepartmentId, ShipModule[]> = {
  patriotic: SHIP_MODULES.filter((m) => m.department === 'patriotic').sort(
    (a, b) => a.tier - b.tier
  ),
  orbital: SHIP_MODULES.filter((m) => m.department === 'orbital').sort(
    (a, b) => a.tier - b.tier
  ),
  hangar: SHIP_MODULES.filter((m) => m.department === 'hangar').sort(
    (a, b) => a.tier - b.tier
  ),
  bridge: SHIP_MODULES.filter((m) => m.department === 'bridge').sort(
    (a, b) => a.tier - b.tier
  ),
  engineering: SHIP_MODULES.filter((m) => m.department === 'engineering').sort(
    (a, b) => a.tier - b.tier
  ),
  robotics: SHIP_MODULES.filter((m) => m.department === 'robotics').sort(
    (a, b) => a.tier - b.tier
  ),
};
