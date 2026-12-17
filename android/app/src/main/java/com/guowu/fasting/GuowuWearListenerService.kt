package com.guowu.fasting

import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import java.nio.charset.StandardCharsets

class GuowuWearListenerService : WearableListenerService() {
  companion object {
    private const val MAX_WEAR_PAYLOAD_BYTES = 131_072
  }

  override fun onMessageReceived(messageEvent: MessageEvent) {
    try {
      if (messageEvent.path == "/guowu/action" &&
          messageEvent.data.isNotEmpty() &&
          messageEvent.data.size <= MAX_WEAR_PAYLOAD_BYTES) {
        val json = String(messageEvent.data, StandardCharsets.UTF_8)
        if (json.isNotBlank()) {
          GuowuWatchBridgeModule.dispatchInboundAction(applicationContext, json)
        }
      }
    } catch (_: Throwable) {
    }
  }

  override fun onDataChanged(dataEvents: DataEventBuffer) {
    try {
      for (event in dataEvents) {
        if (event.type == DataEvent.TYPE_CHANGED) {
          val path = event.dataItem.uri.path ?: continue
          if (path.startsWith("/guowu/action/")) {
            val dataMap = DataMapItem.fromDataItem(event.dataItem).dataMap
            val json = dataMap.getString("json")
            if (!json.isNullOrBlank()) {
              GuowuWatchBridgeModule.dispatchInboundAction(applicationContext, json)
            }
            try {
              Wearable.getDataClient(applicationContext).deleteDataItems(event.dataItem.uri)
            } catch (_: Throwable) {
            }
          }
        }
      }
    } catch (_: Throwable) {
    }
  }
}
