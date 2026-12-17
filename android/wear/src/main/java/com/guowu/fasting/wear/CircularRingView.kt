package com.guowu.fasting.wear

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.util.AttributeSet
import android.view.View

class CircularRingView @JvmOverloads constructor(
  context: Context,
  attrs: AttributeSet? = null
) : View(context, attrs) {

  private val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeCap = Paint.Cap.ROUND
    color = 0x2945B68C
  }

  private val progressPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeCap = Paint.Cap.ROUND
    color = 0xFF45B68C.toInt()
  }

  private val arcRect = RectF()
  private var progressValue: Float = 0f
  private var strokePx: Float = 14f
  private var accentArgb: Int = 0xFF45B68C.toInt()

  fun configure(progress: Float, colorArgb: Int, strokeWidthDp: Float = 6f) {
    progressValue = if (progress.isFinite()) progress.coerceIn(0f, 1f) else 0f
    accentArgb = colorArgb
    val safeStrokeDp = if (strokeWidthDp.isFinite() && strokeWidthDp > 0f) strokeWidthDp else 6f
    strokePx = safeStrokeDp * resources.displayMetrics.density
    trackPaint.strokeWidth = strokePx
    trackPaint.color = (colorArgb and 0x00FFFFFF) or 0x29000000
    progressPaint.strokeWidth = strokePx
    progressPaint.color = colorArgb
    invalidate()
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    if (width <= 0 || height <= 0) return
    val pad = strokePx / 2f + 4f
    if (width - pad <= pad || height - pad <= pad) return
    arcRect.set(pad, pad, width - pad, height - pad)
    canvas.drawArc(arcRect, 0f, 360f, false, trackPaint)
    val sweep = progressValue * 360f
    if (sweep > 0.5f) {
      canvas.drawArc(arcRect, -90f, sweep, false, progressPaint)
    }
  }
}
