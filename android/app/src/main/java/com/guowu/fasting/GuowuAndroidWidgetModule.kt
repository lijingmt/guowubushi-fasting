package com.guowu.fasting

import android.content.Context
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONObject

class GuowuAndroidWidgetModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    companion object {
        private const val MAX_SNAPSHOT_CHARS = 65_536
    }

    override fun getName(): String = "GuowuAndroidWidget"

    @ReactMethod
    fun updateSnapshot(snapshotJson: String, promise: Promise) {
        if (snapshotJson.isBlank()) {
            promise.resolve(false)
            return
        }
        if (snapshotJson.length > MAX_SNAPSHOT_CHARS) {
            promise.resolve(false)
            return
        }
        try {
            JSONObject(snapshotJson)
            val prefs = reactContext.getSharedPreferences(
                GuowuFastingWidgetProvider.PREFS_NAME,
                Context.MODE_PRIVATE
            )
            prefs.edit()
                .putString(GuowuFastingWidgetProvider.KEY_SNAPSHOT_JSON, snapshotJson)
                .apply()
            GuowuFastingWidgetProvider.updateAllWidgets(reactContext)
            promise.resolve(true)
        } catch (_: Throwable) {
            promise.resolve(false)
        }
    }
}
