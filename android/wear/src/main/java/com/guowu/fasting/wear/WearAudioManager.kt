package com.guowu.fasting.wear

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import com.guowu.fasting.R

enum class WearAmbientSound(val raw: String, val rawResId: Int?) {
  RAIN("rain", R.raw.watch_rain),
  OCEAN("ocean", R.raw.watch_ocean),
  INSECTS("insects", R.raw.watch_insects),
  BIRDS("birds", R.raw.watch_birds),
  BELL_ONLY("bell_only", null),
  SILENT("silent", null);

  val hasBell: Boolean
    get() = this != SILENT

  val requiresLite: Boolean
    get() = this == OCEAN || this == INSECTS || this == BIRDS

  fun title(zh: Boolean, hant: Boolean = false): String = when (this) {
    RAIN -> if (hant) "微雨輕音" else if (zh) "微雨轻音" else "Gentle Rain"
    OCEAN -> if (hant) "松濤海潮" else if (zh) "松涛海潮" else "Soft Ocean"
    INSECTS -> if (hant) "夜靜蟲鳴" else if (zh) "夜静虫鸣" else "Night Crickets"
    BIRDS -> if (hant) "晨林鳥語" else if (zh) "晨林鸟语" else "Morning Birds"
    BELL_ONLY -> if (hant) "僅起止禪鐘" else if (zh) "仅起止禅钟" else "Bell Only"
    SILENT -> if (hant) "靜音僅震動" else if (zh) "静音仅震动" else "Silent (Haptic)"
  }

  fun buttonLabel(zh: Boolean, hant: Boolean = false): String =
    if (hant) "音聲: ${title(true, true)}"
    else if (zh) "音声: ${title(true, false)}"
    else "Audio: ${title(false, false)}"

  fun next(): WearAmbientSound {
    val all = values()
    return all[(ordinal + 1) % all.size]
  }

  companion object {
    fun fromRaw(raw: String?): WearAmbientSound =
      values().firstOrNull { it.raw == raw } ?: RAIN
  }
}

object WearAudioManager {
  private const val PREF_NAME = "guowu_wear_audio_prefs"
  private const val KEY_SOUND = "saved_sound"
  private const val GENTLE_AMBIENT_VOLUME = 0.28f
  private const val GENTLE_BELL_VOLUME = 0.42f

  private val audioLock = Any()
  private var ambientPlayer: MediaPlayer? = null
  private var bellPlayer: MediaPlayer? = null
  @Volatile private var isPaused: Boolean = false
  @Volatile var isMuted: Boolean = false
    private set
  @Volatile var currentSound: WearAmbientSound = WearAmbientSound.RAIN
    private set

  fun getSavedSound(context: Context): WearAmbientSound {
    val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
    return WearAmbientSound.fromRaw(prefs.getString(KEY_SOUND, WearAmbientSound.RAIN.raw))
  }

  fun saveSound(context: Context, sound: WearAmbientSound) {
    context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_SOUND, sound.raw)
      .apply()
  }

  fun startSessionAudio(context: Context, sound: WearAmbientSound) {
    synchronized(audioLock) {
      stopAllLocked()
      currentSound = sound
      isPaused = false
      isMuted = (sound == WearAmbientSound.SILENT)
      if (sound == WearAmbientSound.SILENT) return

      if (sound.hasBell) {
        playBellLocked(context, volume = 0.40f)
      }
      val resId = sound.rawResId ?: return
      var mp: MediaPlayer? = null
      try {
        mp = MediaPlayer().apply {
          setAudioAttributes(meditationAudioAttributes())
          val uri = Uri.parse("android.resource://${context.packageName}/$resId")
          setDataSource(context, uri)
          isLooping = true
          setVolume(GENTLE_AMBIENT_VOLUME, GENTLE_AMBIENT_VOLUME)
          setOnErrorListener { player, _, _ ->
            synchronized(audioLock) {
              try {
                player.release()
              } catch (_: Throwable) {
              }
              if (ambientPlayer === player) ambientPlayer = null
            }
            true
          }
          prepare()
          start()
        }
        ambientPlayer = mp
      } catch (_: Throwable) {
        try {
          mp?.release()
        } catch (_: Throwable) {
        }
        ambientPlayer = null
      }
    }
  }

  fun pauseAmbient() {
    synchronized(audioLock) {
      isPaused = true
      try {
        if (ambientPlayer?.isPlaying == true) {
          ambientPlayer?.pause()
        }
      } catch (_: Throwable) {
      }
    }
  }

  fun resumeAmbient() {
    synchronized(audioLock) {
      isPaused = false
      if (isMuted || currentSound.rawResId == null) return
      try {
        ambientPlayer?.start()
      } catch (_: Throwable) {
      }
    }
  }

  fun toggleMute(): Boolean {
    synchronized(audioLock) {
      isMuted = !isMuted
      val vol = if (isMuted) 0f else GENTLE_AMBIENT_VOLUME
      try {
        ambientPlayer?.setVolume(vol, vol)
      } catch (_: Throwable) {
      }
      return isMuted
    }
  }

  fun playIntervalChime(context: Context) {
    synchronized(audioLock) {
      if (isMuted || !currentSound.hasBell) return
      playBellLocked(context, volume = 0.22f)
    }
  }

  fun completeSessionAudio(context: Context, playBell: Boolean) {
    synchronized(audioLock) {
      stopAmbientOnlyLocked()
      if (playBell && !isMuted && currentSound.hasBell) {
        playBellLocked(context, volume = GENTLE_BELL_VOLUME)
      }
    }
  }

  fun stopAmbientOnly() {
    synchronized(audioLock) {
      stopAmbientOnlyLocked()
    }
  }

  fun stopAll() {
    synchronized(audioLock) {
      stopAllLocked()
    }
  }

  private fun releasePlayerSafely(player: MediaPlayer?) {
    if (player == null) return
    try {
      player.stop()
    } catch (_: Throwable) {
    }
    try {
      player.release()
    } catch (_: Throwable) {
    }
  }

  private fun stopAmbientOnlyLocked() {
    isPaused = false
    releasePlayerSafely(ambientPlayer)
    ambientPlayer = null
  }

  private fun stopAllLocked() {
    stopAmbientOnlyLocked()
    releasePlayerSafely(bellPlayer)
    bellPlayer = null
  }

  private fun playBellLocked(context: Context, volume: Float) {
    try {
      bellPlayer?.release()
    } catch (_: Throwable) {
    }
    bellPlayer = null
    var mp: MediaPlayer? = null
    try {
      mp = MediaPlayer().apply {
        setAudioAttributes(meditationAudioAttributes())
        val uri = Uri.parse("android.resource://${context.packageName}/${R.raw.watch_bell}")
        setDataSource(context, uri)
        isLooping = false
        setVolume(volume, volume)
        setOnCompletionListener { player ->
          synchronized(audioLock) {
            try {
              player.release()
            } catch (_: Throwable) {
            }
            if (bellPlayer === player) bellPlayer = null
          }
        }
        setOnErrorListener { player, _, _ ->
          synchronized(audioLock) {
            try {
              player.release()
            } catch (_: Throwable) {
            }
            if (bellPlayer === player) bellPlayer = null
          }
          true
        }
        prepare()
        start()
      }
      bellPlayer = mp
    } catch (_: Throwable) {
      try {
        mp?.release()
      } catch (_: Throwable) {
      }
      bellPlayer = null
    }
  }

  private fun meditationAudioAttributes(): AudioAttributes =
    AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_MEDIA)
      .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
      .build()
}
