package com.guowu.fasting

import android.content.Intent
import android.content.pm.PackageManager
import android.health.connect.HealthConnectException
import android.health.connect.HealthConnectManager
import android.health.connect.ReadRecordsRequestUsingFilters
import android.health.connect.ReadRecordsResponse
import android.health.connect.TimeInstantRangeFilter
import android.health.connect.datatypes.HeartRateVariabilityRmssdRecord
import android.health.connect.datatypes.Record
import android.health.connect.datatypes.RestingHeartRateRecord
import android.health.connect.datatypes.SleepSessionRecord
import android.health.connect.datatypes.StepsRecord
import android.health.connect.datatypes.WeightRecord
import android.net.Uri
import android.os.Build
import android.os.OutcomeReceiver
import android.provider.Settings
import androidx.annotation.RequiresApi
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.util.concurrent.CompletableFuture
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.TimeUnit

class GuowuHealthConnectModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    private val executor = Executors.newSingleThreadExecutor()
    private val callbackExecutor = Executors.newFixedThreadPool(2)

    override fun getName(): String = "GuowuHealthConnect"

    override fun invalidate() {
        super.invalidate()
        executor.shutdownNow()
        callbackExecutor.shutdownNow()
    }

    private fun isHealthConnectProviderInstalled(): Boolean {
        if (Build.VERSION.SDK_INT >= 34) {
            return true
        }
        return try {
            reactContext.packageManager.getPackageInfo("com.google.android.apps.healthdata", 0)
            true
        } catch (_: Exception) {
            false
        }
    }

    @ReactMethod
    fun isAvailable(promise: Promise) {
        promise.resolve(isHealthConnectProviderInstalled())
    }

    @ReactMethod
    fun getStatus(promise: Promise) {
        val map = Arguments.createMap()
        val available = isHealthConnectProviderInstalled()
        map.putBoolean("available", available)
        map.putInt("sdkInt", Build.VERSION.SDK_INT)
        map.putString(
            "mode",
            if (Build.VERSION.SDK_INT >= 34) "platform" else if (available) "provider_apk" else "unavailable"
        )
        promise.resolve(map)
    }

    @ReactMethod
    fun openHealthConnect(promise: Promise) {
        val appDetailsIntent = Intent(
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.fromParts("package", reactContext.packageName, null)
        ).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        val candidates = mutableListOf<Intent>()
        if (Build.VERSION.SDK_INT >= 34) {
            candidates.add(
                Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").apply {
                    putExtra(Intent.EXTRA_PACKAGE_NAME, reactContext.packageName)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            )
            candidates.add(
                Intent("android.health.connect.action.HEALTH_CONNECT_SETTINGS").apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            )
        } else {
            val launch = try {
                reactContext.packageManager.getLaunchIntentForPackage("com.google.android.apps.healthdata")
            } catch (_: Exception) {
                null
            }
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                candidates.add(launch)
            } else {
                candidates.add(
                    Intent(
                        Intent.ACTION_VIEW,
                        Uri.parse("market://details?id=com.google.android.apps.healthdata")
                    ).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                )
            }
        }
        candidates.add(appDetailsIntent)

        for (candidate in candidates) {
            try {
                reactContext.startActivity(candidate)
                promise.resolve(true)
                return
            } catch (_: Exception) {
            }
        }
        promise.resolve(false)
    }

    @ReactMethod
    fun syncLatestMetrics(promise: Promise) {
        val resolveUnavailable = {
            val emptyOut = Arguments.createMap()
            emptyOut.putBoolean("available", false)
            emptyOut.putBoolean("authorized", false)
            emptyOut.putMap("sleepByDate", Arguments.createMap())
            promise.resolve(emptyOut)
        }
        if (executor.isShutdown) {
            resolveUnavailable()
            return
        }
        try {
            executor.execute {
                val available = isHealthConnectProviderInstalled()
                val sleepByDate = Arguments.createMap()
                val out = Arguments.createMap()
                out.putBoolean("available", available)

                if (Build.VERSION.SDK_INT < 34) {
                    out.putBoolean("authorized", false)
                    out.putMap("sleepByDate", sleepByDate)
                    promise.resolve(out)
                    return@execute
                }

                try {
                    val result = Api34HealthConnectReader.readAll(reactContext, callbackExecutor)
                    out.putBoolean("authorized", result.authorized)
                    val w = result.latestWeightKg
                    if (w != null && w.isFinite() && w > 0.0 && w < 400.0) {
                        out.putDouble("latestWeightKg", Math.round(w * 10.0) / 10.0)
                    }
                    val sleepHrs = result.lastNightSleepHours
                    if (sleepHrs != null && sleepHrs.isFinite() && sleepHrs > 0.0 && sleepHrs <= 24.0) {
                        out.putDouble("lastNightSleepHours", sleepHrs)
                    }
                    if (result.todaySteps != null && result.todaySteps >= 0L) {
                        out.putDouble("todaySteps", result.todaySteps.toDouble())
                    }
                    if (result.restingHeartRateBpm != null && result.restingHeartRateBpm in 20L..260L) {
                        out.putDouble("restingHeartRateBpm", result.restingHeartRateBpm.toDouble())
                    }
                    val hrv = result.hrvMs
                    if (hrv != null && hrv.isFinite() && hrv > 0.0 && hrv <= 500.0) {
                        out.putDouble("hrvMs", hrv)
                    }
                    for ((dateKey, hrs) in result.sleepByDate) {
                        if (hrs.isFinite() && hrs > 0.0 && hrs <= 24.0) {
                            sleepByDate.putDouble(dateKey, Math.round(hrs * 10.0) / 10.0)
                        }
                    }
                    out.putMap("sleepByDate", sleepByDate)
                    promise.resolve(out)
                } catch (_: Throwable) {
                    out.putBoolean("authorized", false)
                    out.putMap("sleepByDate", sleepByDate)
                    promise.resolve(out)
                }
            }
        } catch (_: RejectedExecutionException) {
            resolveUnavailable()
        }
    }

    private data class ReadResult(
        val authorized: Boolean,
        val latestWeightKg: Double?,
        val lastNightSleepHours: Double?,
        val todaySteps: Long?,
        val restingHeartRateBpm: Long?,
        val hrvMs: Double?,
        val sleepByDate: Map<String, Double>
    )

    @RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private object Api34HealthConnectReader {
        private val HEALTH_PERMISSIONS = listOf(
            "android.permission.health.READ_SLEEP",
            "android.permission.health.READ_STEPS",
            "android.permission.health.READ_RESTING_HEART_RATE",
            "android.permission.health.READ_HEART_RATE_VARIABILITY",
            "android.permission.health.READ_WEIGHT"
        )

        private fun <T : Record> readType(
            manager: HealthConnectManager,
            executor: java.util.concurrent.Executor,
            recordClass: Class<T>,
            start: Instant,
            end: Instant
        ): List<T> {
            val filter = TimeInstantRangeFilter.Builder()
                .setStartTime(start)
                .setEndTime(end)
                .build()
            val req = ReadRecordsRequestUsingFilters.Builder(recordClass)
                .setTimeRangeFilter(filter)
                .build()
            return try {
                val future = CompletableFuture<List<T>>()
                manager.readRecords(
                    req,
                    executor,
                    object : OutcomeReceiver<ReadRecordsResponse<T>, HealthConnectException> {
                        override fun onResult(result: ReadRecordsResponse<T>) {
                            future.complete(result.records)
                        }

                        override fun onError(error: HealthConnectException) {
                            future.complete(emptyList())
                        }
                    }
                )
                future.get(4, TimeUnit.SECONDS)
            } catch (_: Throwable) {
                emptyList()
            }
        }

        fun readAll(
            context: ReactApplicationContext,
            executor: java.util.concurrent.Executor
        ): ReadResult {
            val anyGranted = HEALTH_PERMISSIONS.any { perm ->
                ContextCompat.checkSelfPermission(context, perm) == PackageManager.PERMISSION_GRANTED
            }
            val manager = context.getSystemService(HealthConnectManager::class.java)
            if (!anyGranted || manager == null) {
                return ReadResult(false, null, null, null, null, null, emptyMap())
            }

            val now = Instant.now()
            val zone = ZoneId.systemDefault()
            val todayStart = LocalDate.now(zone).atStartOfDay(zone).toInstant()
            val sleepStart = now.minus(14, ChronoUnit.DAYS)

            val sleeps = readType(manager, executor, SleepSessionRecord::class.java, sleepStart, now)
            val intervalsByDate = mutableMapOf<String, MutableList<Pair<Long, Long>>>()
            for (rec in sleeps) {
                val startMs = rec.startTime.toEpochMilli()
                val endMs = rec.endTime.toEpochMilli()
                val hrs = Duration.between(rec.startTime, rec.endTime).toMinutes() / 60.0
                if (endMs > startMs && hrs > 0.25 && hrs <= 20.0) {
                    val dStr = rec.endTime.atZone(zone).toLocalDate().toString()
                    intervalsByDate.getOrPut(dStr) { mutableListOf() }.add(startMs to endMs)
                }
            }
            val sleepByDate = mutableMapOf<String, Double>()
            for ((dStr, rawIntervals) in intervalsByDate) {
                if (rawIntervals.isEmpty()) continue
                val sorted = rawIntervals.sortedBy { it.first }
                var mergedMs = 0L
                var curStart = sorted[0].first
                var curEnd = sorted[0].second
                for (i in 1 until sorted.size) {
                    val iv = sorted[i]
                    if (iv.first <= curEnd) {
                        if (iv.second > curEnd) curEnd = iv.second
                    } else {
                        mergedMs += (curEnd - curStart)
                        curStart = iv.first
                        curEnd = iv.second
                    }
                }
                mergedMs += (curEnd - curStart)
                sleepByDate[dStr] = (mergedMs / 3_600_000.0).coerceAtMost(24.0)
            }
            val recentSleepDate = sleepByDate.keys.maxOrNull()
            val lastNightSleepHours = recentSleepDate?.let {
                Math.round((sleepByDate[it] ?: 0.0) * 10.0) / 10.0
            }

            val steps = readType(manager, executor, StepsRecord::class.java, todayStart, now)
            val todaySteps = if (steps.isNotEmpty()) steps.sumOf { it.count } else null

            val rhrs = readType(
                manager,
                executor,
                RestingHeartRateRecord::class.java,
                now.minus(7, ChronoUnit.DAYS),
                now
            )
            val latestRhr = rhrs.maxByOrNull { it.time }?.beatsPerMinute

            val hrvs = readType(
                manager,
                executor,
                HeartRateVariabilityRmssdRecord::class.java,
                now.minus(7, ChronoUnit.DAYS),
                now
            )
            val latestHrv = hrvs.maxByOrNull { it.time }?.heartRateVariabilityMillis

            val weights = readType(
                manager,
                executor,
                WeightRecord::class.java,
                now.minus(30, ChronoUnit.DAYS),
                now
            )
            val latestWeight = weights.maxByOrNull { it.time }?.weight?.inGrams?.div(1000.0)

            return ReadResult(
                authorized = true,
                latestWeightKg = latestWeight,
                lastNightSleepHours = lastNightSleepHours,
                todaySteps = todaySteps,
                restingHeartRateBpm = latestRhr,
                hrvMs = latestHrv,
                sleepByDate = sleepByDate
            )
        }
    }
}
