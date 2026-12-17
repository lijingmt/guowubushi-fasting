package com.guowu.fasting

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.chinese.ChineseTextRecognizerOptions
import java.io.File
import java.io.FileInputStream
import java.io.InputStream
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.TimeUnit
import kotlin.math.max

class GuowuMealVisionModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val executor = Executors.newSingleThreadExecutor()

    override fun getName(): String = "GuowuMealVision"

    override fun invalidate() {
        super.invalidate()
        executor.shutdownNow()
    }

    @ReactMethod
    fun analyzePhoto(uriString: String, promise: Promise) {
        if (executor.isShutdown) {
            promise.reject("E_MODULE_INVALIDATED", "MealVision module invalidated")
            return
        }
        try {
            executor.execute {
                var bitmap: Bitmap? = null
                var scaled: Bitmap? = null
                try {
                    bitmap = decodeSampledBitmap(uriString, 96, 96)
                    if (bitmap == null) {
                        promise.reject("E_IMAGE_LOAD", "Unable to decode meal image from URI")
                        return@execute
                    }

                    scaled = Bitmap.createScaledBitmap(bitmap, 48, 48, true)
                    val width = scaled.width
                    val height = scaled.height
                    val totalPixels = max(1, width * height)
                    val pixels = IntArray(totalPixels)
                    scaled.getPixels(pixels, 0, width, 0, 0, width, height)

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
                } catch (e: Throwable) {
                    promise.reject("E_VISION_FAILED", e.message ?: "Failed to analyze meal image", e)
                } finally {
                    if (scaled != null && scaled != bitmap && !scaled.isRecycled) {
                        scaled.recycle()
                    }
                    if (bitmap != null && !bitmap.isRecycled) {
                        bitmap.recycle()
                    }
                }
            }
        } catch (_: RejectedExecutionException) {
            promise.reject("E_MODULE_INVALIDATED", "MealVision module invalidated")
        }
    }

    private fun openStream(uriString: String): InputStream? {
        if (uriString.isBlank()) return null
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
        if (rawHeight <= 0 || rawWidth <= 0) return null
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

    @ReactMethod
    fun scanFoodBarcodeAndLabel(uriString: String, promise: Promise) {
        if (executor.isShutdown) {
            promise.reject("E_MODULE_INVALIDATED", "MealVision module invalidated")
            return
        }
        try {
            executor.execute {
                var bitmap: Bitmap? = null
                var barcodeScanner: com.google.mlkit.vision.barcode.BarcodeScanner? = null
                var textRecognizer: com.google.mlkit.vision.text.TextRecognizer? = null
                try {
                    bitmap = decodeSampledBitmap(uriString, 1280, 1280)
                    if (bitmap == null) {
                        promise.reject("E_IMAGE_LOAD", "Unable to decode food label photo")
                        return@execute
                    }
                    val image = InputImage.fromBitmap(bitmap, 0)
                    barcodeScanner = BarcodeScanning.getClient()
                    textRecognizer = TextRecognition.getClient(
                        ChineseTextRecognizerOptions.Builder().build()
                    )

                    val barcodesArr = Arguments.createArray()
                    val qrArr = Arguments.createArray()
                    var recognizedText = ""

                    try {
                        val detectedBarcodes = Tasks.await(barcodeScanner.process(image), 10, TimeUnit.SECONDS)
                        for (code in detectedBarcodes) {
                            val value = code.rawValue?.trim() ?: continue
                            if (value.isEmpty()) continue
                            if (code.format == com.google.mlkit.vision.barcode.common.Barcode.FORMAT_QR_CODE) {
                                qrArr.pushString(value)
                            } else {
                                barcodesArr.pushString(value)
                            }
                        }
                    } catch (_: Throwable) {
                        // Non-fatal barcode scan error
                    }

                    try {
                        val visionText = Tasks.await(textRecognizer.process(image), 10, TimeUnit.SECONDS)
                        recognizedText = visionText.text ?: ""
                    } catch (_: Throwable) {
                        // Non-fatal OCR error
                    }

                    val result = Arguments.createMap().apply {
                        putString("engine", "android_mlkit")
                        putArray("barcodes", barcodesArr)
                        putArray("qrPayloads", qrArr)
                        putString("recognizedText", recognizedText)
                    }
                    promise.resolve(result)
                } catch (e: Throwable) {
                    promise.reject("E_SCAN_FAILED", e.message ?: "Failed to scan food photo", e)
                } finally {
                    try { bitmap?.recycle() } catch (_: Throwable) {}
                    try { barcodeScanner?.close() } catch (_: Throwable) {}
                    try { textRecognizer?.close() } catch (_: Throwable) {}
                }
            }
        } catch (_: RejectedExecutionException) {
            promise.reject("E_MODULE_INVALIDATED", "MealVision module invalidated")
        }
    }

    @ReactMethod
    fun getNetworkType(promise: Promise) {
        try {
            val cm = reactApplicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            if (cm == null) {
                promise.resolve("wifi")
                return
            }
            val active = cm.activeNetwork
            if (active == null) {
                promise.resolve("none")
                return
            }
            val caps = cm.getNetworkCapabilities(active)
            if (caps == null || !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) {
                promise.resolve("none")
                return
            }
            val kind = when {
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                    caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "wifi"
                caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "cellular"
                else -> "wifi"
            }
            promise.resolve(kind)
        } catch (_: Throwable) {
            promise.resolve("wifi")
        }
    }
}
