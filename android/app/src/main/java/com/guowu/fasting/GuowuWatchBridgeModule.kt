package com.guowu.fasting

import android.content.Context
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import org.json.JSONArray
import org.json.JSONObject
import java.nio.charset.StandardCharsets
import java.util.concurrent.atomic.AtomicBoolean

class GuowuWatchBridgeModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  companion object {
    private const val PREFS_NAME = "guowu_wear_bridge"
    private const val KEY_PENDING_ACTIONS = "pending_actions_v1"
    private const val KEY_LAST_STATE = "last_state_json_v1"
    private const val MAX_PENDING = 60

    @Volatile
    private var activeModule: GuowuWatchBridgeModule? = null

    @Volatile
    private var listenerCount: Int = 0

    private val queueLock = Any()

    fun pushStateToWear(context: Context, jsonString: String) {
      val appCtx = context.applicationContext
      appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_LAST_STATE, jsonString)
        .apply()

      if (!isPlayServicesAvailable(appCtx)) return

      try {
        val dataReq = PutDataMapRequest.create("/guowu/state").apply {
          dataMap.putString("stateJson", jsonString)
          dataMap.putLong("updatedAt", System.currentTimeMillis())
          setUrgent()
        }.asPutDataRequest()
        Wearable.getDataClient(appCtx).putDataItem(dataReq)

        val bytes = jsonString.toByteArray(StandardCharsets.UTF_8)
        Wearable.getNodeClient(appCtx).connectedNodes
          .addOnSuccessListener { nodes ->
            val msgClient = Wearable.getMessageClient(appCtx)
            for (node in nodes) {
              msgClient.sendMessage(node.id, "/guowu/state", bytes)
            }
          }
      } catch (_: Throwable) {
        // Non-fatal on devices without Wear OS companion service
      }
    }

    fun dispatchInboundAction(context: Context, jsonString: String) {
      val appCtx = context.applicationContext
      var isSyncRequest = false
      try {
        val obj = JSONObject(jsonString)
        if (obj.optString("type") == "sync_request") {
          isSyncRequest = true
          val cached = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_LAST_STATE, null)
          if (!cached.isNullOrEmpty()) {
            pushStateToWear(appCtx, cached)
          }
        }
      } catch (_: Throwable) {
      }

      val (mod, hasListeners) = synchronized(queueLock) {
        activeModule to (listenerCount > 0)
      }
      if (mod != null && hasListeners && mod.reactContext.hasActiveReactInstance()) {
        try {
          val params = Arguments.createMap().apply {
            putString("json", jsonString)
          }
          mod.reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit("GuowuWatchAction", params)
          return
        } catch (_: Throwable) {
          // Fall through to persistent queue
        }
      }

      synchronized(queueLock) {
        val prefs = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_PENDING_ACTIONS, "[]") ?: "[]"
        val arr = try {
          JSONArray(raw)
        } catch (_: Throwable) {
          JSONArray()
        }
        if (isSyncRequest) {
          for (i in 0 until arr.length()) {
            if (arr.optString(i, "").contains("\"sync_request\"")) {
              return
            }
          }
        }
        arr.put(jsonString)
        val trimmed = JSONArray()
        val start = maxOf(0, arr.length() - MAX_PENDING)
        for (i in start until arr.length()) {
          val item = arr.optString(i, "")
          if (item.isNotEmpty()) trimmed.put(item)
        }
        prefs.edit().putString(KEY_PENDING_ACTIONS, trimmed.toString()).apply()
      }
    }

    private fun isPlayServicesAvailable(context: Context): Boolean {
      return try {
        GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS
      } catch (_: Throwable) {
        false
      }
    }
  }

  override fun getName(): String = "GuowuWatchBridge"

  override fun initialize() {
    super.initialize()
    synchronized(queueLock) {
      activeModule = this
    }
  }

  override fun invalidate() {
    synchronized(queueLock) { if (activeModule === this) {
      activeModule = null
      listenerCount = 0
    } }
    super.invalidate()
  }

  @ReactMethod
  fun addListener(eventName: String) {
    synchronized(queueLock) {
      listenerCount += 1
    }
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    synchronized(queueLock) {
      listenerCount = maxOf(0, listenerCount - count)
    }
  }

  @ReactMethod
  fun pushWatchState(jsonString: String, promise: Promise) {
    pushStateToWear(reactContext.applicationContext, jsonString)
    promise.resolve(true)
  }

  @ReactMethod
  fun drainPendingWatchActions(promise: Promise) {
    val result = Arguments.createArray()
    synchronized(queueLock) {
      val prefs = reactContext.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      val raw = prefs.getString(KEY_PENDING_ACTIONS, "[]") ?: "[]"
      prefs.edit().remove(KEY_PENDING_ACTIONS).apply()
      try {
        val arr = JSONArray(raw)
        for (i in 0 until arr.length()) {
          val s = arr.optString(i, "")
          if (s.isNotEmpty()) result.pushString(s)
        }
      } catch (_: Throwable) {
      }
    }
    promise.resolve(result)
  }

  @ReactMethod
  fun getWatchStatus(promise: Promise) {
    val ctx = reactContext.applicationContext
    if (!isPlayServicesAvailable(ctx)) {
      promise.resolve(Arguments.createMap().apply {
        putBoolean("isSupported", false)
        putBoolean("isPaired", false)
        putBoolean("isWatchAppInstalled", false)
        putBoolean("isReachable", false)
      })
      return
    }
    try {
      val settled = AtomicBoolean(false)
      val resolveOnce: (Boolean, Boolean, Boolean, Boolean) -> Unit = { supported, paired, installed, reachable ->
        if (settled.compareAndSet(false, true)) {
          promise.resolve(Arguments.createMap().apply {
            putBoolean("isSupported", supported)
            putBoolean("isPaired", paired)
            putBoolean("isWatchAppInstalled", installed)
            putBoolean("isReachable", reachable)
          })
        }
      }
      Wearable.getNodeClient(ctx).connectedNodes
        .addOnSuccessListener { nodes ->
          val hasNode = nodes.isNotEmpty()
          resolveOnce(true, hasNode, hasNode, nodes.any { it.isNearby })
        }
        .addOnFailureListener {
          resolveOnce(true, false, false, false)
        }
        .addOnCanceledListener {
          resolveOnce(true, false, false, false)
        }
    } catch (_: Throwable) {
      promise.resolve(Arguments.createMap().apply {
        putBoolean("isSupported", false)
        putBoolean("isPaired", false)
        putBoolean("isWatchAppInstalled", false)
        putBoolean("isReachable", false)
      })
    }
  }
}
