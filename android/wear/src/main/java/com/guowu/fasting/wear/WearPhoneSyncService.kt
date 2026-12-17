package com.guowu.fasting.wear

import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.WearableListenerService
import java.nio.charset.StandardCharsets

class WearPhoneSyncService : WearableListenerService() {
  override fun onMessageReceived(messageEvent: MessageEvent) {
    try {
      if (messageEvent.path == "/guowu/action" || messageEvent.path == "/guowu/state") {
        if (messageEvent.path == "/guowu/state") {
          val json = String(messageEvent.data, StandardCharsets.UTF_8)
          if (json.isNotBlank()) {
            WearSyncManager.applyIncomingStateJson(applicationContext, json)
          }
        }
      }
    } catch (_: Throwable) {
    }
  }

  override fun onDataChanged(dataEvents: DataEventBuffer) {
    try {
      for (event in dataEvents) {
        if (event.type == DataEvent.TYPE_CHANGED && event.dataItem.uri.path == "/guowu/state") {
          val json = DataMapItem.fromDataItem(event.dataItem).dataMap.getString("stateJson")
          if (!json.isNullOrBlank()) {
            WearSyncManager.applyIncomingStateJson(applicationContext, json)
          }
        }
      }
    } catch (_: Throwable) {
    }
  }
}
