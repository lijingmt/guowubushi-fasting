package com.guowu.fasting.wear

import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.WearableListenerService
import java.nio.charset.StandardCharsets

class WearPhoneSyncService : WearableListenerService() {
  companion object {
    private const val MAX_WEAR_PAYLOAD_BYTES = 131_072
  }

  override fun onMessageReceived(messageEvent: MessageEvent) {
    try {
      if (messageEvent.path == "/guowu/state" &&
          messageEvent.data.isNotEmpty() &&
          messageEvent.data.size <= MAX_WEAR_PAYLOAD_BYTES) {
        val json = String(messageEvent.data, StandardCharsets.UTF_8)
        if (json.isNotBlank()) {
          WearSyncManager.applyIncomingStateJson(applicationContext, json)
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
