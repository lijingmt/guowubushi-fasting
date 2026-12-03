package com.guowu.fasting

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileInputStream
import java.io.InputStream
import java.util.concurrent.Executors
import kotlin.math.max

class GuowuMealVisionModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val executor = Executors.newSingleThreadExecutor()

    override fun getName(): String = "GuowuMealVision"

    @ReactMethod
    fun analyzePhoto(uriString: String, promise: Promise) {
        executor.execute {
            try {
                val bitmap = decodeSampledBitmap(uriString, 96, 96)
                if (bitmap == null) {
                    promise.reject("E_IMAGE_LOAD", "Unable to decode meal image from URI")
                    return@execute
                }

                val scaled = Bitmap.createScaledBitmap(bitmap, 48, 48, true)
                if (scaled != bitmap) {
                    bitmap.recycle()
                }

                val width = scaled.width
                val height = scaled.height
                val totalPixels = max(1, width * height)
                val pixels = IntArray(totalPixels)
                scaled.getPixels(pixels, 0, width, 0, 0, width, height)
                scaled.recycle()

                var greenCount = 0
                var warmProteinCount = 0
                var goldenCarbCount = 0
                var brothLightCount = 0
                var brightnessSum = 0.0
                var saturationSum = 0.0

                val hsv = FloatArray(3)
                for (px in pixels) {
                    Color.colorToHSV(px, hsv)
                    val h = hsv[0] // 0..360
                    val s = hsv[1] // 0..1
                    val v = hsv[2] // 0..1

                    brightnessSum += v
                    saturationSum += s

                    if (h in 65f..165f && s >= 0.2f) {
                        greenCount += 1
                    } else if (((h in 0f..32f) || (h >= 335f)) && s >= 0.22f && v in 0.18f..0.85f) {
                        warmProteinCount += 1
                    } else if (h in 32f..65f && s >= 0.22f && v >= 0.35f) {
                        goldenCarbCount += 1
                    } else if (s < 0.2f && v >= 0.62f) {
                        brothLightCount += 1
                    }
                }

                val colorProfile = Arguments.createMap().apply {
                    putDouble("greenRatio", greenCount.toDouble() / totalPixels)
                    putDouble("warmProteinRatio", warmProteinCount.toDouble() / totalPixels)
                    putDouble("goldenCarbRatio", goldenCarbCount.toDouble() / totalPixels)
                    putDouble("brothLightRatio", brothLightCount.toDouble() / totalPixels)
                    putDouble("avgBrightness", brightnessSum / totalPixels)
                    putDouble("avgSaturation", saturationSum / totalPixels)
                }

                val result = Arguments.createMap().apply {
                    putString("engine", "android_hsv")
                    putArray("labels", Arguments.createArray())
                    putMap("colorProfile", colorProfile)
                }
                promise.resolve(result)
            } catch (e: Exception) {
                promise.reject("E_VISION_FAILED", e.message ?: "Failed to analyze meal image", e)
            }
        }
    }

    private fun openStream(uriString: String): InputStream? {
        return when {
            uriString.startsWith("content://") ->
                reactApplicationContext.contentResolver.openInputStream(Uri.parse(uriString))
            uriString.startsWith("file://") -> {
                val path = Uri.parse(uriString).path ?: return null
                FileInputStream(File(path))
            }
            else -> {
                val file = File(uriString)
                if (file.exists()) FileInputStream(file) else null
            }
        }
    }

    private fun decodeSampledBitmap(uriString: String, reqWidth: Int, reqHeight: Int): Bitmap? {
        val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        openStream(uriString)?.use { stream ->
            BitmapFactory.decodeStream(stream, null, boundsOpts)
        } ?: return null

        var inSampleSize = 1
        val rawHeight = boundsOpts.outHeight
        val rawWidth = boundsOpts.outWidth
        if (rawHeight > reqHeight || rawWidth > reqWidth) {
            val halfHeight = rawHeight / 2
            val halfWidth = rawWidth / 2
            while (halfHeight / inSampleSize >= reqHeight && halfWidth / inSampleSize >= reqWidth) {
                inSampleSize *= 2
            }
        }

        val decodeOpts = BitmapFactory.Options().apply {
            this.inSampleSize = inSampleSize
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        return openStream(uriString)?.use { stream ->
            BitmapFactory.decodeStream(stream, null, decodeOpts)
        }
    }
}
