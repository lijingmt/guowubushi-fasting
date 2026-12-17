package com.guowu.fasting.wear

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

object WearHaptics {
  private fun getVibrator(context: Context): Vibrator? {
    return try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        vm?.defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
      }
    } catch (_: Throwable) {
      null
    }
  }

  fun tapStart(context: Context) {
    vibrateOneShot(context, 45L, 140)
  }

  fun tapTick(context: Context) {
    vibrateOneShot(context, 24L, 95)
  }

  fun tapSuccess(context: Context) {
    try {
      val vibrator = getVibrator(context) ?: return
      if (!vibrator.hasVibrator()) return
      val timings = longArrayOf(0, 45, 75, 85)
      val amplitudes = intArrayOf(0, 140, 0, 220)
      vibrator.vibrate(VibrationEffect.createWaveform(timings, amplitudes, -1))
    } catch (_: Throwable) {
    }
  }

  fun tapMeditationComplete(context: Context) {
    try {
      val vibrator = getVibrator(context) ?: return
      if (!vibrator.hasVibrator()) return
      // Progressive 3-beat singing-bowl wake: soft -> medium -> warm resolve
      val timings = longArrayOf(0, 110, 220, 170, 260, 280)
      val amplitudes = intArrayOf(0, 110, 0, 175, 0, 240)
      vibrator.vibrate(VibrationEffect.createWaveform(timings, amplitudes, -1))
    } catch (_: Throwable) {
    }
  }

  private fun vibrateOneShot(context: Context, durationMs: Long, amplitude: Int) {
    try {
      val vibrator = getVibrator(context) ?: return
      if (!vibrator.hasVibrator()) return
      vibrator.vibrate(VibrationEffect.createOneShot(durationMs, amplitude))
    } catch (_: Throwable) {
    }
  }
}
