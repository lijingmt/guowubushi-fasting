package com.guowu.fasting.wear

import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.ColorBuilders
import androidx.wear.protolayout.DimensionBuilders
import androidx.wear.protolayout.LayoutElementBuilders
import androidx.wear.protolayout.ModifiersBuilders
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.TimelineBuilders
import androidx.wear.tiles.RequestBuilders
import androidx.wear.tiles.TileBuilders
import androidx.wear.tiles.TileService
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import java.util.Calendar
import java.util.Locale

class GuowuWearTileService : TileService() {

  override fun onTileRequest(requestParams: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> {
    val st = WearSyncManager.getState(this)
    val zh = st.isZh
    val hant = st.isHant
    val cal = Calendar.getInstance()
    val hour = cal.get(Calendar.HOUR_OF_DAY)
    val shichen = if (zh) WearChineseTime.shichenZh(hour, hant) else WearChineseTime.shichenEn(hour)
    val hex = WearChineseTime.hexagramShort(hour, hant)
    val symbol = WearChineseTime.hexagramSymbol(hour)
    val headerLine = if (zh) "$symbol $shichen · $hex" else "$symbol $shichen · NoonFast"
    val phase = st.currentPhase()
    val safeRemSec = maxOf(0, phase.remainingSec)
    val remHours = safeRemSec / 3600
    val remMins = (safeRemSec % 3600) / 60
    val remText = String.format(Locale.US, "%dh %02dm", remHours, remMins)

    val launchClickable = ModifiersBuilders.Clickable.Builder()
      .setId("open_watch_app")
      .setOnClick(
        ActionBuilders.LaunchAction.Builder()
          .setAndroidActivity(
            ActionBuilders.AndroidActivity.Builder()
              .setPackageName(packageName)
              .setClassName(MainWatchActivity::class.java.name)
              .build()
          )
          .build()
      )
      .build()

    val accentColor = if (phase.isFasting) 0xFF45B68C.toInt() else 0xFFE8B84B.toInt()
    val statusLine = if (hant) {
      if (phase.isFasting) "過午修行中 · 餘 $remText" else "進食視窗 · 餘 $remText"
    } else if (zh) {
      if (phase.isFasting) "过午修行中 · 余 $remText" else "进食窗口 · 余 $remText"
    } else {
      if (phase.isFasting) "Fasting · $remText" else "Eating · $remText"
    }

    val col = LayoutElementBuilders.Column.Builder()
      .setWidth(DimensionBuilders.expand())
      .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER)
      .addContent(
        LayoutElementBuilders.Text.Builder()
          .setText(headerLine)
          .setMaxLines(1)
          .setOverflow(LayoutElementBuilders.TEXT_OVERFLOW_ELLIPSIZE_END)
          .setFontStyle(
            LayoutElementBuilders.FontStyle.Builder()
              .setSize(DimensionBuilders.sp(15f))
              .setWeight(LayoutElementBuilders.FONT_WEIGHT_BOLD)
              .setColor(ColorBuilders.argb(accentColor))
              .build()
          )
          .build()
      )
      .addContent(LayoutElementBuilders.Spacer.Builder().setHeight(DimensionBuilders.dp(6f)).build())
      .addContent(
        LayoutElementBuilders.Text.Builder()
          .setText(statusLine)
          .setMaxLines(1)
          .setOverflow(LayoutElementBuilders.TEXT_OVERFLOW_ELLIPSIZE_END)
          .setFontStyle(
            LayoutElementBuilders.FontStyle.Builder()
              .setSize(DimensionBuilders.sp(13f))
              .setColor(ColorBuilders.argb(0xFFFFFFFF.toInt()))
              .build()
          )
          .build()
      )
      .addContent(LayoutElementBuilders.Spacer.Builder().setHeight(DimensionBuilders.dp(10f)).build())
      .addContent(
        LayoutElementBuilders.Box.Builder()
          .setModifiers(
            ModifiersBuilders.Modifiers.Builder()
              .setClickable(launchClickable)
              .setBackground(
                ModifiersBuilders.Background.Builder()
                  .setColor(ColorBuilders.argb(accentColor))
                  .setCorner(ModifiersBuilders.Corner.Builder().setRadius(DimensionBuilders.dp(18f)).build())
                  .build()
              )
              .setPadding(
                ModifiersBuilders.Padding.Builder()
                  .setStart(DimensionBuilders.dp(14f))
                  .setEnd(DimensionBuilders.dp(14f))
                  .setTop(DimensionBuilders.dp(6f))
                  .setBottom(DimensionBuilders.dp(6f))
                  .build()
              )
              .build()
          )
          .addContent(
            LayoutElementBuilders.Text.Builder()
              .setText(if (hant) "打開過午 / 起坐" else if (zh) "打开过午 / 起坐" else "Open / Meditate")
              .setMaxLines(1)
              .setOverflow(LayoutElementBuilders.TEXT_OVERFLOW_ELLIPSIZE_END)
              .setFontStyle(
                LayoutElementBuilders.FontStyle.Builder()
                  .setSize(DimensionBuilders.sp(12f))
                  .setWeight(LayoutElementBuilders.FONT_WEIGHT_BOLD)
                  .setColor(ColorBuilders.argb(0xFF000000.toInt()))
                  .build()
              )
              .build()
          )
          .build()
      )
      .build()

    val root = LayoutElementBuilders.Box.Builder()
      .setWidth(DimensionBuilders.expand())
      .setHeight(DimensionBuilders.expand())
      .setVerticalAlignment(LayoutElementBuilders.VERTICAL_ALIGN_CENTER)
      .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER)
      .setModifiers(
        ModifiersBuilders.Modifiers.Builder()
          .setClickable(launchClickable)
          .setBackground(
            ModifiersBuilders.Background.Builder()
              .setColor(ColorBuilders.argb(0xFF000000.toInt()))
              .build()
          )
          .build()
      )
      .addContent(col)
      .build()

    val tile = TileBuilders.Tile.Builder()
      .setResourcesVersion("1")
      .setFreshnessIntervalMillis(15 * 60_000L)
      .setTileTimeline(
        TimelineBuilders.Timeline.Builder()
          .addTimelineEntry(
            TimelineBuilders.TimelineEntry.Builder()
              .setLayout(
                LayoutElementBuilders.Layout.Builder().setRoot(root).build()
              )
              .build()
          )
          .build()
      )
      .build()

    return Futures.immediateFuture(tile)
  }

  override fun onTileResourcesRequest(requestParams: RequestBuilders.ResourcesRequest): ListenableFuture<ResourceBuilders.Resources> {
    return Futures.immediateFuture(
      ResourceBuilders.Resources.Builder().setVersion("1").build()
    )
  }
}
