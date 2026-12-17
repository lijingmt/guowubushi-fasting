import type { Language } from '../i18n/translations';
import { tx, txf } from '../i18n/uiPhrasebook';

export type CoursePersonaMode = 'zen' | 'secular';

export interface FourteenDayLesson {
  day: number;
  titleZh: string;
  actionZh: string;
  whyZh: string;
  titleEn: string;
  actionEn: string;
  whyEn: string;
}

export const FOURTEEN_DAY_LESSONS: readonly FourteenDayLesson[] = [
  {
    day: 1,
    titleZh: '认识午后收窗边界',
    actionZh: '今天只做一件事：13:30 吃饱高蛋白午餐后刷牙，开启 16 小时修复窗。',
    whyZh: '进食结束后前 4 小时胰岛素回落，稳住午餐蛋白就不会晚间报复性嘴馋。',
    titleEn: 'Anchor Your Cutoff Window',
    actionEn: 'Finish a protein-rich lunch cleanly and brush your teeth to close the window.',
    whyEn: 'Stable post-lunch insulin prevents evening rebound hunger.',
  },
  {
    day: 2,
    titleZh: '电解质胜过硬扛',
    actionZh: '傍晚微饿时喝 250ml 淡盐温水或清茶，不碰零卡甜味饮料。',
    whyZh: '甜味素会诱发脑内期待进食信号，淡盐温水可迅速缓解假性饥饿。',
    titleEn: 'Electrolytes Over Willpower',
    actionEn: 'Drink 250ml warm mineral water or plain tea instead of sweet drinks.',
    whyEn: 'Minerals calm mild cortisol-driven cravings without triggering cephalic insulin.',
  },
  {
    day: 3,
    titleZh: '晚间 2 分钟呼气收摄',
    actionZh: '饭点感到习惯性嘴馋时，用 4-4-6 呼吸或 2 分钟《清静经》渡过波峰。',
    whyZh: '饥饿素（Ghrelin）脉冲通常仅维持 12–15 分钟，松肩慢呼即自然平息。',
    titleEn: 'Ride the 2-Minute Craving Wave',
    actionEn: 'When evening habit triggers hit, sit through a 2-minute slow exhale reset.',
    whyEn: 'Ghrelin spikes peak briefly and recede naturally once attention shifts.',
  },
  {
    day: 4,
    titleZh: '早晨清肠温和唤醒',
    actionZh: '晨起空腹 300ml 温开水，拉伸 5 分钟后再进入早食或延续净腹。',
    whyZh: '温和补水重启肠胃迷走神经与基础代谢流转。',
    titleEn: 'Gentle Morning Hydration',
    actionEn: 'Start the morning with 300ml warm water and 5 minutes of light mobility.',
    whyEn: 'Hydration supports morning alertness before your first meal.',
  },
  {
    day: 5,
    titleZh: '第一口优先蛋白与蔬菜',
    actionZh: '开窗进食先吃 2 口绿叶菜或鸡蛋/豆腐，最后再碰精致主食。',
    whyZh: '进食顺序可压低餐后血糖峰谷约 30%，午后更不容易困倦。',
    titleEn: 'Protein & Fiber First',
    actionEn: 'Eat greens and protein first before rice, noodles, or fruit.',
    whyEn: 'Meal sequencing flattens glucose spikes and afternoon fatigue.',
  },
  {
    day: 6,
    titleZh: '正念咀嚼减慢节奏',
    actionZh: '今日午餐放下手机 10 分钟，每口细嚼 15 下。',
    whyZh: '饱腹瘦素传到大脑约需 15–20 分钟，放慢自然减少 15% 过量摄入。',
    titleEn: 'Slow Mindful Chewing',
    actionEn: 'Put the phone aside for the first 10 minutes of lunch.',
    whyEn: 'Satiety hormones require ~15 minutes to register fullness.',
  },
  {
    day: 7,
    titleZh: '一周代谢与定力复盘',
    actionZh: '睡前打开「统计」查看本周睡眠与断食双修共振趋势。',
    whyZh: '看见身体轻盈正反馈，自律从「勉强」变成「舒服的本能」。',
    titleEn: 'Weekly Mind-Body Check-In',
    actionEn: 'Review your 7-day sleep and fasting correlation inside Stats.',
    whyEn: 'Seeing tangible recovery reinforces effortless consistency.',
  },
  {
    day: 8,
    titleZh: '14–16h 脂肪动员阈值',
    actionZh: '保持干净黑咖啡/清茶/水，感受第 14 小时后头脑骤然清亮的切换。',
    whyZh: '糖原渐耗后酮体温和上升，大脑偏好清洁燃料，专注力更稳。',
    titleEn: 'Enter the 14–16h Metabolic Switch',
    actionEn: 'Keep fasting hours strictly clean (water, tea, black coffee).',
    whyEn: 'Mild ketone elevation often brings noticeable mental clarity.',
  },
  {
    day: 9,
    titleZh: '不以社交零食破窗',
    actionZh: '办公室遇到下午茶邀约，举一杯热乌龙/普洱茶微笑同行。',
    whyZh: '守住手里的热杯子就能守住社交氛围，也不打断自噬窗。',
    titleEn: 'Navigate Office Temptations',
    actionEn: 'Hold a warm cup of oolong or herbal tea during social breaks.',
    whyEn: 'You stay socially present without breaking your metabolic window.',
  },
  {
    day: 10,
    titleZh: '听经伴修替代情绪性进食',
    actionZh: '工作疲惫想靠甜食奖励自己时，改成闭眼听 3 分钟《心经》或沉香钟。',
    whyZh: '疲劳往往伪装成饥饿；3 分钟副交感重启比甜食真正解乏。',
    titleEn: 'Rest Instead of Stress Snacking',
    actionEn: 'Swap stress snacks for a 3-minute calm audio pause.',
    whyEn: 'Autonomic decompression relieves fatigue without a sugar crash.',
  },
  {
    day: 11,
    titleZh: '经期/低睡日懂得松窗',
    actionZh: '若本机显示昨夜睡不足 6 小时，主动选「温柔 14h」护养气血。',
    whyZh: '真正可持续的自律懂得顺天适身，疲惫硬扛只会升高皮质醇。',
    titleEn: 'Flex Cleanly on Low-Sleep Days',
    actionEn: 'Shorten to a 14h gentle window whenever sleep falls below 6 hours.',
    whyEn: 'Smart flexibility protects cortisol balance and long-term adherence.',
  },
  {
    day: 12,
    titleZh: '睡前 3 小时胃部清空',
    actionZh: '确保入睡前胃部已基本清空，只啜少量温水润喉。',
    whyZh: '消化停工可让夜间生长激素与深度睡眠比例显著上升。',
    titleEn: 'Empty Gut Before Bed',
    actionEn: 'Keep the final 3 hours before sleep completely food-free.',
    whyEn: 'Resting digestion deepens slow-wave sleep overnight.',
  },
  {
    day: 13,
    titleZh: '破断食温柔复食礼仪',
    actionZh: '长断食后开餐先喝温热清汤，10 分钟后再吃主菜，拒食冰饮油炸。',
    whyZh: '保护苏醒期的肠胃黏膜，避免胰岛素过猛冲击。',
    titleEn: 'Gentle Breaking-Fast Ritual',
    actionEn: 'Open long fasts with warm broth before solid food.',
    whyEn: 'A soft warm opening protects digestion and steadies blood sugar.',
  },
  {
    day: 14,
    titleZh: '过午成习 · 自在长修',
    actionZh: '两周稳态达成！选定一部终身伴修经典或 7 日打卡徽章，稳稳延续。',
    whyZh: '节律已融入昼夜呼吸，无需强求外力，自然身轻心明。',
    titleEn: '14-Day Rhythm Established',
    actionEn: 'Choose a signature classic or weekly rhythm to keep effortless poise.',
    whyEn: 'Your circadian window is now second nature.',
  },
] as const;

const COURSE_HANT_CHAR_MAP: Record<string, string> = {
  与: '與', 专: '專', 两: '兩', 举: '舉', 乌: '烏', 习: '習', 仅: '僅', 从: '從', 仪: '儀', 优: '優',
  会: '會', 传: '傳', 伪: '偽', 体: '體', 养: '養', 内: '內', 净: '淨', 减: '減', 击: '擊', 办: '辦',
  动: '動', 励: '勵', 劳: '勞', 势: '勢', 压: '壓', 双: '雙', 发: '發', 变: '變', 叶: '葉', 号: '號',
  后: '後', 听: '聽', 启: '啟', 员: '員', 唤: '喚', 围: '圍', 复: '復', 头: '頭', 奖: '獎', 干: '乾',
  开: '開', 强: '強', 态: '態', 惯: '慣', 护: '護', 报: '報', 换: '換', 摄: '攝', 断: '斷', 无: '無',
  时: '時', 昼: '晝', 显: '顯', 机: '機', 松: '鬆', 气: '氣', 汤: '湯', 洁: '潔', 渐: '漸', 温: '溫',
  热: '熱', 盐: '鹽', 盘: '盤', 确: '確', 礼: '禮', 稳: '穩', 节: '節', 苏: '蘇', 见: '見', 计: '計',
  认: '認', 让: '讓', 识: '識', 诱: '誘', 谢: '謝', 谷: '穀', 质: '質', 趋: '趨', 转: '轉', 轻: '輕',
  边: '邊', 达: '達', 过: '過', 进: '進', 适: '適', 选: '選', 里: '裡', 钟: '鐘', 长: '長', 闭: '閉',
  间: '間', 阈: '閾', 静: '靜', 顺: '順', 饥: '飢', 饭: '飯', 饮: '飲', 饱: '飽', 饿: '餓', 馈: '饋',
  馋: '饞', 骤: '驟', 鸡: '雞', 龙: '龍', 脑: '腦', 肠: '腸', 终: '終', 经: '經', 结: '結', 统: '統',
  绪: '緒', 续: '續', 维: '維', 绿: '綠', 缓: '緩', 冲: '衝',
};

function toZhHantCourseText(input: string): string {
  return input.replace(/[^\u0000-\u00ff]/g, (ch) => COURSE_HANT_CHAR_MAP[ch] ?? ch);
}

export function getCourseLessonForProgress(
  completedDays: number,
  currentStreak: number,
  persona: CoursePersonaMode = 'zen',
  language: Language = 'zh'
): {
  lesson: FourteenDayLesson;
  totalDays: number;
  title: string;
  action: string;
  why: string;
  badgeText: string;
} {
  const safeCompleted = Number.isFinite(completedDays) ? Math.floor(completedDays) : 0;
  const safeStreak = Number.isFinite(currentStreak) ? Math.floor(currentStreak) : 0;
  const idx = Math.max(
    0,
    Math.min(FOURTEEN_DAY_LESSONS.length - 1, Math.max(safeCompleted, safeStreak))
  );
  const lesson = FOURTEEN_DAY_LESSONS[idx];
  const rawLang = typeof language === 'string' ? language.trim() : '';
  const isHant =
    !/^zh[-_]hans\b/i.test(rawLang) &&
    (rawLang === 'zh-Hant' || /^zh[-_](?:hant|tw|hk|mo)\b/i.test(rawLang));
  const isZh = rawLang === 'zh' || isHant || /^zh(?:[-_]|$)/i.test(rawLang);
  return {
    lesson,
    totalDays: FOURTEEN_DAY_LESSONS.length,
    title: isHant ? toZhHantCourseText(lesson.titleZh) : isZh ? lesson.titleZh : tx(language, lesson.titleEn),
    action: isHant ? toZhHantCourseText(lesson.actionZh) : isZh ? lesson.actionZh : tx(language, lesson.actionEn),
    why: isHant ? toZhHantCourseText(lesson.whyZh) : isZh ? lesson.whyZh : tx(language, lesson.whyEn),
    badgeText: isHant
      ? persona === 'secular'
        ? `14天代謝穩態課 · 第 ${lesson.day}/14 課`
        : `14日過午定慧課 · 第 ${lesson.day}/14 課`
      : isZh
      ? persona === 'secular'
        ? `14天代谢稳态课 · 第 ${lesson.day}/14 课`
        : `14日过午定慧课 · 第 ${lesson.day}/14 课`
      : txf(language, '14-Day Rhythm Course · Day {0}/14', lesson.day),
  };
}
