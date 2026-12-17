package com.guowu.fasting

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.widget.RemoteViews
import org.json.JSONObject
import java.util.Locale

class GuowuFastingWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            try {
                updateWidget(context, appWidgetManager, appWidgetId)
            } catch (_: Throwable) {
            }
        }
    }

    companion object {
        const val PREFS_NAME = "guowu_widget_prefs"
        const val KEY_SNAPSHOT_JSON = "snapshot_json"

        fun updateAllWidgets(context: Context) {
            try {
                val manager = AppWidgetManager.getInstance(context)
                val component = ComponentName(context, GuowuFastingWidgetProvider::class.java)
                val ids = manager.getAppWidgetIds(component)
                if (ids.isNotEmpty()) {
                    for (id in ids) {
                        try {
                            updateWidget(context, manager, id)
                        } catch (_: Throwable) {
                        }
                    }
                }
            } catch (_: Throwable) {
            }
        }

        private fun localizedStrings(rawLang: String): Array<String> {
            val lang = rawLang.trim().lowercase(Locale.ROOT).replace('_', '-')
            val parts = lang.split('-').filter { it.isNotEmpty() }
            val isZh = lang == "zh" || lang.startsWith("zh-")
            val isHant = isZh && (
                !parts.contains("hans") &&
                    (parts.contains("hant") || parts.contains("tw") || parts.contains("hk") || parts.contains("mo"))
            )
            return when {
                isHant -> arrayOf("過午不食 · 隨順身心", "輕觸打開今日齋戒與飲水記錄", "今日飲水", "齋戒中", "齋戒進行中", "進食視窗", "已斷食", "目標", "清淡溫食，細嚼八分飽", "餘", "天")
                isZh -> arrayOf("过午不食 · 随顺身心", "轻触打开今日斋戒与饮水记录", "今日饮水", "斋戒中", "斋戒进行中", "进食窗口", "已断食", "目标", "清淡温食，注意节制八分饱", "余", "天")
                lang.startsWith("ja") -> arrayOf("午後断食 · 穏やかな律動", "タップして断食と水分記録を開く", "水分", "断食中", "断食進行中", "食事時間", "経過", "目標", "腹八分目・温かい食事", "残り", "日")
                lang.startsWith("ko") -> arrayOf("오후단식 · 고요한 리듬", "탭하여 단식 및 수분 기록 열기", "수분", "단식 중", "단식 진행 중", "식사 시간", "경과", "목표", "따뜻하고 가벼운 식사", "남음", "일")
                lang.startsWith("es") -> arrayOf("NoonFast · Ritmo Sereno", "Toca para abrir tu registro", "Agua", "Ayuno", "Ayuno activo", "Ventana", "Ayunado", "Meta", "Comida tibia y ligera", "Quedan", "d")
                lang.startsWith("fr") -> arrayOf("NoonFast · Rythme Serein", "Appuyez pour ouvrir le journal", "Eau", "Jeûne", "Jeûne en cours", "Fenêtre", "Écoulé", "Objectif", "Repas doux et chaud", "Reste", "j")
                lang.startsWith("de") -> arrayOf("NoonFast · Stiller Rhythmus", "Tippen für Fasten- & Wasserlog", "Wasser", "Fasten", "Fasten aktiv", "Essfenster", "Vergangen", "Ziel", "Leichte, warme Mahlzeit", "Rest", "T")
                lang.startsWith("pt") -> arrayOf("NoonFast · Ritmo Sereno", "Toque para abrir seu registro", "Água", "Jejum", "Jejum ativo", "Janela", "Jejum", "Meta", "Refeição leve e morna", "Restam", "d")
                lang.startsWith("ru") -> arrayOf("NoonFast · Спокойный ритм", "Нажмите, чтобы открыть журнал", "Вода", "Пост", "Пост активен", "Окно еды", "Прошло", "Цель", "Лёгкая тёплая еда", "Осталось", "д")
                lang.startsWith("it") -> arrayOf("NoonFast · Ritmo Sereno", "Tocca per aprire il diario", "Acqua", "Digiuno", "Digiuno attivo", "Finestra", "Digiuno", "Obiettivo", "Pasto caldo e leggero", "Restano", "g")
                lang.startsWith("ar") -> arrayOf("NoonFast · إيقاع هادئ", "اضغط لفتح سجل الصيام والماء", "الماء", "صيام", "الصيام نشط", "نافذة الأكل", "مضى", "الهدف", "وجبة دافئة وخفيفة", "المتبقي", "ي")
                lang.startsWith("hi") -> arrayOf("NoonFast · शांत लय", "उपवास व जल लॉग खोलने के लिए टैप करें", "जल", "उपवास", "उपवास सक्रिय", "भोजन समय", "बीता", "लक्ष्य", "हल्का गर्म भोजन", "शेष", "दि")
                lang.startsWith("vi") -> arrayOf("NoonFast · Nhịp Thanh Tĩnh", "Chạm để mở nhật ký nhịn ăn", "Nước", "Nhịn ăn", "Đang nhịn ăn", "Khung ăn", "Đã nhịn", "Mục tiêu", "Bữa ăn ấm nhẹ", "Còn", "n")
                lang.startsWith("th") -> arrayOf("NoonFast · จังหวะสงบ", "แตะเพื่อเปิดบันทึกการอดอาหาร", "น้ำ", "อดอาหาร", "กำลังอดอาหาร", "ช่วงรับประทาน", "ผ่านมา", "เป้าหมาย", "อาหารอุ่นเบา", "เหลือ", "วัน")
                lang.startsWith("id") || lang.startsWith("in") -> arrayOf("NoonFast · Ritme Tenang", "Ketuk untuk buka catatan puasa & air", "Air", "Puasa", "Puasa Aktif", "Jendela Makan", "Berpuasa", "Target", "Makanan hangat & ringan", "Sisa", "h")
                else -> arrayOf("NoonFast · Mindful Rhythm", "Tap to open fasting & hydration log", "Water", "Fasting", "Fasting Active", "Eating Window", "Fasted", "Goal", "Light warm nourishment", "Left", "d")
            }
        }

        private fun updateWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val rawJson = prefs.getString(KEY_SNAPSHOT_JSON, null)

            var json: JSONObject? = null
            if (!rawJson.isNullOrBlank()) {
                json = try {
                    JSONObject(rawJson)
                } catch (_: Exception) {
                    null
                }
            }

            val rawLang = json?.optString("language", "")?.takeIf { it.isNotBlank() }
                ?: Locale.getDefault().toLanguageTag()
            val lang = rawLang.trim().lowercase(Locale.ROOT).replace('_', '-')
            val isZh = lang == "zh" || lang.startsWith("zh-")
            val copy = localizedStrings(lang)

            var phaseTitle = copy[0]
            var detailText = copy[1]
            var waterText = "${copy[2]} 0 ml"
            var isFasting = false

            if (json != null) {
                isFasting = json.optString("mode", "eating") == "fasting"
                val stageName = if (isZh) {
                    json.optString("stageTitleZh", "")
                } else {
                    json.optString("stageTitleEn", "")
                }
                val rawElapsedMin = json.optDouble("fastingElapsedMinutes", 0.0)
                val baseElapsedMin = if (rawElapsedMin.isFinite() && rawElapsedMin >= 0.0) rawElapsedMin else 0.0
                val updatedAtMs = json.optDouble("updatedAt", 0.0)
                val sinceUpdateMin = if (updatedAtMs.isFinite() && updatedAtMs > 946_684_800_000.0) {
                    ((System.currentTimeMillis() - updatedAtMs) / 60_000.0).coerceIn(0.0, 24.0 * 60.0)
                } else {
                    0.0
                }
                val fastStartMs = json.optDouble("fastStartEpochMs", 0.0)
                val liveElapsedMin = if (isFasting && fastStartMs.isFinite() && fastStartMs > 946_684_800_000.0) {
                    ((System.currentTimeMillis() - fastStartMs) / 60_000.0).coerceIn(0.0, 7.0 * 24.0 * 60.0)
                } else if (isFasting) {
                    (baseElapsedMin + sinceUpdateMin).coerceAtMost(7.0 * 24.0 * 60.0)
                } else {
                    0.0
                }
                val elapsedHours = maxOf(baseElapsedMin, liveElapsedMin) / 60.0
                val rawTargetHours = json.optDouble("targetDurationHours", 16.0)
                val targetHours = if (rawTargetHours.isFinite() && rawTargetHours > 0.0) rawTargetHours.coerceIn(1.0, 72.0) else 16.0
                val baseCountdownMins = json.optInt("countdownMinutes", 0).coerceAtLeast(0)
                val countdownMins = (baseCountdownMins - sinceUpdateMin.toInt()).coerceAtLeast(0)
                val streak = json.optInt("currentStreak", 0).coerceAtLeast(0)
                val waterMl = json.optInt("todayWaterMl", 0).coerceAtLeast(0)
                val waterGoalMl = json.optInt("dailyWaterGoalMl", 2000).coerceIn(250, 10000)

                phaseTitle = if (isFasting) {
                    if (stageName.isNotBlank()) "${copy[3]} · $stageName" else copy[4]
                } else {
                    copy[5]
                }
                detailText = if (isFasting) {
                    String.format(Locale.US, "%s %.1f h / %s %.0f h", copy[6], elapsedHours, copy[7], targetHours)
                } else if (countdownMins > 0) {
                    val h = countdownMins / 60
                    val m = countdownMins % 60
                    String.format(Locale.US, "%s %dh %02dm · %s", copy[9], h, m, copy[8])
                } else {
                    copy[8]
                }
                waterText = if (streak > 0) {
                    "${copy[2]} $waterMl / $waterGoalMl ml · 🔥 $streak${copy[10]}"
                } else {
                    "${copy[2]} $waterMl / $waterGoalMl ml"
                }
            }

            val isNight = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
            val titleColor = Color.parseColor(if (isNight) "#F5F2EA" else "#2C3E35")
            val subtitleColor = Color.parseColor(if (isNight) "#B7C8C0" else "#5C6B62")
            val accentColor = Color.parseColor(
                if (isFasting) {
                    if (isNight) "#73DBB0" else "#265947"
                } else {
                    if (isNight) "#F2C96B" else "#8A5A36"
                }
            )

            val views = RemoteViews(context.packageName, R.layout.widget_guowu_fasting)
            views.setTextViewText(R.id.widget_title, phaseTitle)
            views.setTextViewText(R.id.widget_subtitle, detailText)
            views.setTextViewText(R.id.widget_water, waterText)
            views.setTextColor(R.id.widget_title, titleColor)
            views.setTextColor(R.id.widget_subtitle, subtitleColor)
            views.setTextColor(R.id.widget_water, accentColor)
            views.setContentDescription(R.id.widget_root, "$phaseTitle. $detailText. $waterText")

            val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
                ?: Intent(context, MainActivity::class.java)
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            val pendingIntent = PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
