package com.guowu.fasting.wear

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import org.json.JSONObject
import java.nio.charset.StandardCharsets
import java.util.UUID
import java.util.concurrent.CopyOnWriteArraySet

object WearSyncManager {
  private const val PREFS_NAME = "guowu_wear_watch_state"
  private const val KEY_STATE = "watch_state_v1"

  private val mainHandler = Handler(Looper.getMainLooper())
  private val listeners = CopyOnWriteArraySet<(WearWatchState) -> Unit>()

  @Volatile
  private var cachedState: WearWatchState? = null

  fun getState(context: Context): WearWatchState {
    val existing = cachedState ?: run {
      val raw = context.applicationContext
        .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .getString(KEY_STATE, null)
      val restored = WearWatchState.fromJsonString(raw) ?: WearWatchState.defaultState()
      cachedState = restored
      restored
    }
    existing.ensureTodayBucket()
    return existing
  }

  fun addListener(listener: (WearWatchState) -> Unit) {
    listeners.add(listener)
  }

  fun removeListener(listener: (WearWatchState) -> Unit) {
    listeners.remove(listener)
  }

  fun applyIncomingStateJson(context: Context, rawJson: String) {
    val incoming = WearWatchState.fromJsonString(rawJson) ?: return
    val current = getState(context)
    current.ensureTodayBucket()

    current.updatedAt = incoming.updatedAt
    current.mode = incoming.mode
    current.cutoffHour = incoming.cutoffHour
    current.fastStartEpochMs = incoming.fastStartEpochMs
    current.fastEndEpochMs = incoming.fastEndEpochMs
    current.targetDurationHours = incoming.targetDurationHours
    current.stageTitleZh = incoming.stageTitleZh
    current.stageTitleEn = incoming.stageTitleEn
    current.shichenZh = incoming.shichenZh
    current.shichenEn = incoming.shichenEn
    current.currentStreak = incoming.currentStreak
    current.hasCheckedToday = incoming.hasCheckedToday || current.hasCheckedToday
    current.todayWaterMl = maxOf(incoming.todayWaterMl, current.todayWaterMl)
    current.dailyWaterGoalMl = maxOf(500, incoming.dailyWaterGoalMl)
    current.todayMeditationMinutes = maxOf(incoming.todayMeditationMinutes, current.todayMeditationMinutes)
    current.todayCravingSurvivedCount = maxOf(incoming.todayCravingSurvivedCount, current.todayCravingSurvivedCount)
    current.language = incoming.language
    current.subscriptionTier = incoming.subscriptionTier

    saveAndNotify(context, current)
  }

  fun requestSyncFromPhone(context: Context) {
    sendActionToPhone(context, "sync_request", JSONObject())
  }

  fun startFasting(context: Context, durationHours: Double = 16.0) {
    val safeHours = if (durationHours.isFinite() && durationHours > 0.0) durationHours else 16.0
    val st = getState(context)
    val nowMs = System.currentTimeMillis()
    st.mode = "fasting"
    st.fastStartEpochMs = nowMs
    st.fastEndEpochMs = nowMs + (safeHours * 3600_000.0).toLong()
    st.targetDurationHours = safeHours
    saveAndNotify(context, st)
    WearHaptics.tapStart(context)
    sendActionToPhone(context, "start_fasting", JSONObject().apply {
      put("durationHours", safeHours)
    })
  }

  fun completeFasting(context: Context) {
    val st = getState(context)
    st.mode = "eating"
    st.fastStartEpochMs = null
    st.fastEndEpochMs = null
    st.hasCheckedToday = true
    saveAndNotify(context, st)
    WearHaptics.tapSuccess(context)
    sendActionToPhone(context, "complete_fasting", JSONObject())
  }

  fun cancelFasting(context: Context) {
    val st = getState(context)
    st.mode = "eating"
    st.fastStartEpochMs = null
    st.fastEndEpochMs = null
    saveAndNotify(context, st)
    WearHaptics.tapTick(context)
    sendActionToPhone(context, "cancel_fasting", JSONObject())
  }

  fun addWater(context: Context, amountMl: Int = 250) {
    val st = getState(context)
    st.todayWaterMl += amountMl
    saveAndNotify(context, st)
    WearHaptics.tapTick(context)
    sendActionToPhone(context, "add_water", JSONObject().apply {
      put("amountMl", amountMl)
      put("drinkType", "water")
    })
  }

  fun recordDailyCheckIn(context: Context) {
    val st = getState(context)
    if (!st.hasCheckedToday) {
      st.currentStreak += 1
    }
    st.hasCheckedToday = true
    saveAndNotify(context, st)
    WearHaptics.tapSuccess(context)
    sendActionToPhone(context, "daily_checkin", JSONObject().apply {
      put("completed", true)
    })
  }

  fun recordCravingSurvived(context: Context) {
    val st = getState(context)
    st.todayCravingSurvivedCount += 1
    saveAndNotify(context, st)
    WearHaptics.tapSuccess(context)
    sendActionToPhone(context, "record_craving", JSONObject().apply {
      put("survived", true)
      put("durationSec", 60)
    })
  }

  fun recordCompletedMeditation(context: Context, minutes: Int, modeRaw: String, hour: Int) {
    val st = getState(context)
    st.todayMeditationMinutes += maxOf(1, minutes)
    saveAndNotify(context, st)
    sendActionToPhone(context, "complete_meditation", JSONObject().apply {
      put("durationMinutes", maxOf(1, minutes))
      put("mode", modeRaw)
      put("hour", hour)
      put("savedToHealthOnWatch", false)
    })
  }

  private fun saveAndNotify(context: Context, state: WearWatchState) {
    state.updatedAt = System.currentTimeMillis()
    cachedState = state
    context.applicationContext
      .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_STATE, state.toJson().toString())
      .apply()

    mainHandler.post {
      for (listener in listeners) {
        listener(state)
      }
    }
  }

  private fun sendActionToPhone(context: Context, type: String, payload: JSONObject) {
    val appCtx = context.applicationContext
    val actionId = UUID.randomUUID().toString()
    payload.put("actionId", actionId)
    payload.put("type", type)
    payload.put("timestamp", System.currentTimeMillis())
    val jsonString = payload.toString()
    val bytes = jsonString.toByteArray(StandardCharsets.UTF_8)

    try {
      Wearable.getNodeClient(appCtx).connectedNodes
        .addOnSuccessListener { nodes ->
          if (nodes.isNotEmpty()) {
            val msgClient = Wearable.getMessageClient(appCtx)
            for (node in nodes) {
              msgClient.sendMessage(node.id, "/guowu/action", bytes)
                .addOnFailureListener {
                  putActionDataFallback(appCtx, actionId, jsonString)
                }
            }
          } else {
            putActionDataFallback(appCtx, actionId, jsonString)
          }
        }
        .addOnFailureListener {
          putActionDataFallback(appCtx, actionId, jsonString)
        }
    } catch (_: Throwable) {
      // Offline standalone Watch operation continues cleanly
    }
  }

  private fun putActionDataFallback(context: Context, actionId: String, jsonString: String) {
    try {
      val req = PutDataMapRequest.create("/guowu/action/$actionId").apply {
        dataMap.putString("json", jsonString)
        setUrgent()
      }.asPutDataRequest()
      Wearable.getDataClient(context).putDataItem(req)
    } catch (_: Throwable) {
    }
  }
}
