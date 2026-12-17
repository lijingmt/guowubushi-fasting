package com.guowu.fasting

import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.Locale
import java.util.UUID

class GuowuSoftSpeechModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), TextToSpeech.OnInitListener {

    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var pendingPromise: Promise? = null
    private var pendingUtteranceId: String? = null
    private var queuedRequest: SpeechRequest? = null

    private data class SpeechRequest(
        val text: String,
        val locale: String,
        val volume: Float,
        val rate: Float,
        val pitch: Float,
        val promise: Promise
    )

    override fun getName(): String = "GuowuSoftSpeech"

    override fun onInit(status: Int) {
        var nextReq: SpeechRequest? = null
        synchronized(this) {
            val engine = tts
            if (status == TextToSpeech.SUCCESS && engine != null) {
                ttsReady = true
                engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) {}
                    override fun onDone(utteranceId: String?) {
                        resolvePendingIfMatches(utteranceId)
                    }

                    @Deprecated("Deprecated in Java")
                    override fun onError(utteranceId: String?) {
                        resolvePendingIfMatches(utteranceId)
                    }

                    override fun onError(utteranceId: String?, errorCode: Int) {
                        resolvePendingIfMatches(utteranceId)
                    }

                    override fun onStop(utteranceId: String?, interrupted: Boolean) {
                        resolvePendingIfMatches(utteranceId)
                    }
                })
                nextReq = queuedRequest
                queuedRequest = null
            } else {
                ttsReady = false
                try {
                    engine?.shutdown()
                } catch (_: Exception) {
                }
                tts = null
                queuedRequest?.promise?.resolve(false)
                queuedRequest = null
            }
        }
        nextReq?.let { dispatchSpeech(it) }
    }

    private fun resolvePendingIfMatches(utteranceId: String?) {
        synchronized(this) {
            if (utteranceId != null && utteranceId == pendingUtteranceId) {
                pendingUtteranceId = null
                pendingPromise?.resolve(true)
                pendingPromise = null
            }
        }
    }

    private fun ensureEngine(): Boolean {
        if (tts == null) {
            ttsReady = false
            tts = try {
                TextToSpeech(reactApplicationContext, this)
            } catch (_: Throwable) {
                null
            }
        }
        return tts != null
    }

    @ReactMethod
    fun speak(
        text: String,
        locale: String,
        volume: Double,
        rateMultiplier: Double,
        pitch: Double,
        promise: Promise
    ) {
        if (text.isBlank()) {
            promise.resolve(false)
            return
        }
        val safeVolume = if (volume.isFinite()) volume.toFloat().coerceIn(0.05f, 1.0f) else 0.7f
        val safeRate = if (rateMultiplier.isFinite()) rateMultiplier.toFloat().coerceIn(0.5f, 1.3f) else 0.9f
        val safePitch = if (pitch.isFinite()) pitch.toFloat().coerceIn(0.75f, 1.25f) else 1.0f
        val req = SpeechRequest(
            text = text,
            locale = locale,
            volume = safeVolume,
            rate = safeRate,
            pitch = safePitch,
            promise = promise
        )
        synchronized(this) {
            if (!ensureEngine()) {
                promise.resolve(false)
                return
            }
            if (!ttsReady) {
                queuedRequest?.promise?.resolve(false)
                queuedRequest = req
                return
            }
        }
        dispatchSpeech(req)
    }

    @ReactMethod
    fun stop(promise: Promise) {
        synchronized(this) {
            queuedRequest?.promise?.resolve(false)
            queuedRequest = null
            pendingUtteranceId = null
            pendingPromise?.resolve(true)
            pendingPromise = null
            try {
                tts?.stop()
            } catch (_: Exception) {
            }
        }
        promise.resolve(true)
    }

    private fun dispatchSpeech(req: SpeechRequest) {
        synchronized(this) {
            val engine = tts
            if (engine == null) {
                req.promise.resolve(false)
                return
            }
            pendingUtteranceId = null
            pendingPromise?.resolve(false)
            pendingPromise = req.promise
            val uttId = UUID.randomUUID().toString()
            pendingUtteranceId = uttId

            try {
                val normalizedLocale = req.locale.trim().replace('_', '-').ifBlank { "en-US" }
                val targetLocale = Locale.forLanguageTag(normalizedLocale)
                var langResult = engine.setLanguage(targetLocale)
                if (langResult == TextToSpeech.LANG_MISSING_DATA || langResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                    val baseLang = targetLocale.language
                    if (!baseLang.isNullOrBlank()) {
                        langResult = engine.setLanguage(Locale(baseLang))
                    }
                }
                if (langResult == TextToSpeech.LANG_MISSING_DATA || langResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                    engine.language = Locale.US
                }
                engine.setSpeechRate(req.rate)
                engine.setPitch(req.pitch)

                val params = Bundle().apply {
                    putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, req.volume)
                    putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, uttId)
                }
                val speakStatus = engine.speak(req.text, TextToSpeech.QUEUE_FLUSH, params, uttId)
                if (speakStatus == TextToSpeech.ERROR) {
                    pendingUtteranceId = null
                    pendingPromise = null
                    req.promise.resolve(false)
                }
            } catch (_: Exception) {
                pendingUtteranceId = null
                pendingPromise = null
                req.promise.resolve(false)
            }
        }
    }

    override fun invalidate() {
        super.invalidate()
        synchronized(this) {
            queuedRequest?.promise?.resolve(false)
            queuedRequest = null
            pendingUtteranceId = null
            pendingPromise?.resolve(false)
            pendingPromise = null
            try {
                tts?.stop()
                tts?.shutdown()
            } catch (_: Exception) {
            }
            tts = null
            ttsReady = false
        }
    }
}
