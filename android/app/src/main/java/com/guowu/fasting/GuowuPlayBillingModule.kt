package com.guowu.fasting

import android.app.Activity
import android.os.Build
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.ConsumeParams
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference

class GuowuPlayBillingModule(private val reactCtx: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactCtx), PurchasesUpdatedListener {

  private val proProductIds = setOf(
    "com.guowu.fasting.pro.monthly",
    "com.guowu.fasting.pro.yearly"
  )
  private val liteProductIds = setOf(
    "com.guowu.fasting.lite.monthly",
    "com.guowu.fasting.lite.yearly"
  )
  private val teaTipProductIds = setOf(
    "com.guowu.fasting.tip.tea6",
    "com.guowu.fasting.tip.tea18",
    "com.guowu.fasting.tip.tea68"
  )

  private val productDetailsCache = ConcurrentHashMap<String, ProductDetails>()
  private val billingLock = Any()
  @Volatile private var billingClient: BillingClient? = null
  @Volatile private var pendingPurchasePromise: Promise? = null
  @Volatile private var pendingPurchaseProductId: String? = null
  @Volatile private var invalidated = false
  private val billingExecutor = Executors.newFixedThreadPool(2)

  private fun swapPendingPurchasePromise(
    nextPromise: Promise?,
    nextProductId: String?
  ): Pair<Promise?, String?> {
    synchronized(billingLock) {
      val prev = pendingPurchasePromise to pendingPurchaseProductId
      pendingPurchasePromise = nextPromise
      pendingPurchaseProductId = nextProductId
      return prev
    }
  }

  private fun takePendingPurchasePromise(): Pair<Promise?, String?> =
    swapPendingPurchasePromise(null, null)

  override fun getName(): String = "GuowuPlayBilling"

  private fun resolveBillingChannel(): Pair<Boolean, String> {
    return when (BuildConfig.GUOWU_BILLING_MODE) {
      "play" -> true to "google_play"
      "direct" -> false to "direct_free"
      else -> {
        val installer = try {
          val pm = reactCtx.packageManager
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            pm.getInstallSourceInfo(reactCtx.packageName).installingPackageName
          } else {
            @Suppress("DEPRECATION")
            pm.getInstallerPackageName(reactCtx.packageName)
          }
        } catch (_: Exception) {
          null
        }
        if (installer == "com.android.vending") {
          true to "google_play"
        } else {
          false to "direct_free"
        }
      }
    }
  }

  private fun getOrCreateClient(): BillingClient {
    synchronized(billingLock) {
      val existing = billingClient
      if (existing != null) return existing
      val created = BillingClient.newBuilder(reactCtx)
        .setListener(this)
        .enablePendingPurchases(
          PendingPurchasesParams.newBuilder()
            .enableOneTimeProducts()
            .build()
        )
        .enableAutoServiceReconnection()
        .build()
      billingClient = created
      return created
    }
  }

  private fun ensureConnected(onResult: (Boolean) -> Unit) {
    if (invalidated) {
      onResult(false)
      return
    }
    val client = getOrCreateClient()
    if (client.isReady) {
      onResult(true)
      return
    }
    val completed = AtomicBoolean(false)
    try {
      client.startConnection(object : BillingClientStateListener {
        override fun onBillingSetupFinished(billingResult: BillingResult) {
          if (completed.compareAndSet(false, true)) {
            onResult(!invalidated && billingResult.responseCode == BillingClient.BillingResponseCode.OK)
          }
        }

        override fun onBillingServiceDisconnected() {
          if (completed.compareAndSet(false, true)) {
            onResult(false)
          }
        }
      })
    } catch (_: Throwable) {
      if (completed.compareAndSet(false, true)) {
        onResult(false)
      }
    }
  }

  private fun parseIsoTrialDays(isoPeriod: String?): Int {
    if (isoPeriod.isNullOrBlank()) return 0
    val trimmed = isoPeriod.trim().uppercase(Locale.ROOT)
    if (!trimmed.startsWith("P")) return 0
    val num = trimmed.drop(1).dropLast(1).toIntOrNull() ?: return 0
    if (num <= 0) return 0
    return when {
      trimmed.endsWith("D") -> num
      trimmed.endsWith("W") -> num * 7
      trimmed.endsWith("M") -> num * 30
      trimmed.endsWith("Y") -> num * 365
      else -> 0
    }
  }

  private fun pickBestSubOffer(details: ProductDetails): ProductDetails.SubscriptionOfferDetails? {
    val offers = details.subscriptionOfferDetails ?: return null
    return offers.firstOrNull { offer ->
      offer.pricingPhases.pricingPhaseList.firstOrNull()?.priceAmountMicros == 0L
    } ?: offers.firstOrNull()
  }

  private fun queryProductDetailsSync(
    client: BillingClient,
    ids: List<String>,
    productType: String
  ): List<ProductDetails> {
    if (ids.isEmpty()) return emptyList()
    val items = ids.map { pid ->
      QueryProductDetailsParams.Product.newBuilder()
        .setProductId(pid)
        .setProductType(productType)
        .build()
    }
    val params = QueryProductDetailsParams.newBuilder()
      .setProductList(items)
      .build()
    val latch = CountDownLatch(1)
    val foundRef = AtomicReference<List<ProductDetails>>(emptyList())
    client.queryProductDetailsAsync(params) { billingResult, queryProductDetailsResult ->
      if (billingResult.responseCode == BillingClient.BillingResponseCode.OK) {
        foundRef.set(queryProductDetailsResult.productDetailsList ?: emptyList())
      }
      latch.countDown()
    }
    latch.await(15, TimeUnit.SECONDS)
    return foundRef.get()
  }

  @ReactMethod
  fun getBillingMode(promise: Promise) {
    val (enabled, channel) = resolveBillingChannel()
    val map = Arguments.createMap().apply {
      putBoolean("enabled", enabled)
      putString("channel", channel)
      putString("buildMode", BuildConfig.GUOWU_BILLING_MODE)
    }
    promise.resolve(map)
  }

  @ReactMethod
  fun isAvailable(promise: Promise) {
    val (enabled, _) = resolveBillingChannel()
    if (!enabled) {
      promise.resolve(false)
      return
    }
    ensureConnected { ready ->
      promise.resolve(ready)
    }
  }

  @ReactMethod
  fun fetchProducts(productIds: ReadableArray, promise: Promise) {
    val (enabled, _) = resolveBillingChannel()
    if (!enabled) {
      promise.resolve(Arguments.createArray())
      return
    }
    ensureConnected { ready ->
      if (!ready || invalidated) {
        promise.resolve(Arguments.createArray())
        return@ensureConnected
      }
      if (billingExecutor.isShutdown) {
        promise.resolve(Arguments.createArray())
        return@ensureConnected
      }
      try {
        billingExecutor.execute {
          if (invalidated) {
            promise.resolve(Arguments.createArray())
            return@execute
          }
          try {
            val client = getOrCreateClient()
            val allIds = (0 until productIds.size()).mapNotNull { idx ->
              productIds.getString(idx)?.trim()?.takeIf { it.isNotEmpty() }
            }.distinct()
            val subIds = allIds.filter { proProductIds.contains(it) || liteProductIds.contains(it) }
            val inappIds = allIds.filter { teaTipProductIds.contains(it) }

            val allDetails = mutableListOf<ProductDetails>()
            allDetails.addAll(queryProductDetailsSync(client, subIds, BillingClient.ProductType.SUBS))
            allDetails.addAll(queryProductDetailsSync(client, inappIds, BillingClient.ProductType.INAPP))

            for (pd in allDetails) {
              productDetailsCache[pd.productId] = pd
            }

            val arr = Arguments.createArray()
            val sorted = allDetails.sortedBy { pd ->
              if (pd.productType == BillingClient.ProductType.SUBS) {
                val offer = pickBestSubOffer(pd)
                val paidPhase = offer?.pricingPhases?.pricingPhaseList?.lastOrNull { it.priceAmountMicros > 0L }
                  ?: offer?.pricingPhases?.pricingPhaseList?.lastOrNull()
                (paidPhase?.priceAmountMicros ?: 0L).toDouble()
              } else {
                (pd.oneTimePurchaseOfferDetails?.priceAmountMicros ?: 0L).toDouble()
              }
            }

            for (pd in sorted) {
              val item = Arguments.createMap()
              item.putString("id", pd.productId)
              item.putString("displayName", pd.name)
              item.putString("description", pd.description)

              if (pd.productType == BillingClient.ProductType.SUBS) {
                val offer = pickBestSubOffer(pd)
                val phases = offer?.pricingPhases?.pricingPhaseList ?: emptyList()
                val trialPhase = phases.firstOrNull { it.priceAmountMicros == 0L }
                val paidPhase = phases.lastOrNull { it.priceAmountMicros > 0L } ?: phases.lastOrNull()

                item.putString("type", "autoRenewable")
                item.putString("displayPrice", paidPhase?.formattedPrice ?: "")
                item.putDouble("price", (paidPhase?.priceAmountMicros ?: 0L) / 1_000_000.0)
                item.putBoolean("hasFreeTrial", trialPhase != null)
                item.putInt("trialDays", parseIsoTrialDays(trialPhase?.billingPeriod))
              } else {
                val inappOffer = pd.oneTimePurchaseOfferDetails
                item.putString("type", "consumable")
                item.putString("displayPrice", inappOffer?.formattedPrice ?: "")
                item.putDouble("price", (inappOffer?.priceAmountMicros ?: 0L) / 1_000_000.0)
                item.putBoolean("hasFreeTrial", false)
                item.putInt("trialDays", 0)
              }
              arr.pushMap(item)
            }
            promise.resolve(arr)
          } catch (t: Throwable) {
            promise.reject("PLAY_FETCH_ERROR", t.localizedMessage ?: "Failed to fetch products", t)
          }
        }
      } catch (_: RejectedExecutionException) {
        promise.resolve(Arguments.createArray())
      }
    }
  }

  private fun queryPurchasesStrict(client: BillingClient, productType: String): Pair<Boolean, List<Purchase>> {
    val latch = CountDownLatch(1)
    val okRef = AtomicBoolean(false)
    val foundRef = AtomicReference<List<Purchase>>(emptyList())
    val params = QueryPurchasesParams.newBuilder()
      .setProductType(productType)
      .build()
    try {
      client.queryPurchasesAsync(params) { billingResult, list ->
        if (billingResult.responseCode == BillingClient.BillingResponseCode.OK) {
          okRef.set(true)
          foundRef.set(list)
        }
        latch.countDown()
      }
      val completed = latch.await(10, TimeUnit.SECONDS)
      return (completed && okRef.get()) to foundRef.get()
    } catch (_: Throwable) {
      return false to emptyList()
    }
  }

  private fun queryPurchasesSync(client: BillingClient, productType: String): List<Purchase> =
    queryPurchasesStrict(client, productType).second

  private fun querySubPurchasesSync(client: BillingClient): List<Purchase> =
    queryPurchasesSync(client, BillingClient.ProductType.SUBS)

  private fun queryInAppPurchasesSync(client: BillingClient): List<Purchase> =
    queryPurchasesSync(client, BillingClient.ProductType.INAPP)

  @ReactMethod
  fun purchase(productId: String, promise: Promise) {
    val trimmedId = productId.trim()
    val (enabled, _) = resolveBillingChannel()
    if (!enabled || trimmedId.isEmpty() || invalidated) {
      val map = Arguments.createMap().apply {
        putString("status", "unavailable")
        putString("productId", trimmedId)
      }
      promise.resolve(map)
      return
    }

    val activity: Activity? = reactCtx.currentActivity
    if (activity == null) {
      val map = Arguments.createMap().apply {
        putString("status", "error")
        putString("productId", trimmedId)
        putString("errorMessage", "No foreground Activity available")
      }
      promise.resolve(map)
      return
    }

    ensureConnected { ready ->
      if (!ready || invalidated) {
        val map = Arguments.createMap().apply {
          putString("status", "unavailable")
          putString("productId", trimmedId)
        }
        promise.resolve(map)
        return@ensureConnected
      }

      if (billingExecutor.isShutdown) {
        promise.resolve(Arguments.createMap().apply {
          putString("status", "unavailable")
          putString("productId", trimmedId)
        })
        return@ensureConnected
      }

      try {
        billingExecutor.execute {
          if (invalidated) {
            promise.resolve(Arguments.createMap().apply {
              putString("status", "unavailable")
              putString("productId", trimmedId)
            })
            return@execute
          }
          var swappedIn = false
          try {
            val client = getOrCreateClient()
            var details = productDetailsCache[trimmedId]
            if (details == null) {
              val isSub = proProductIds.contains(trimmedId) || liteProductIds.contains(trimmedId)
              val queried = queryProductDetailsSync(
                client,
                listOf(trimmedId),
                if (isSub) BillingClient.ProductType.SUBS else BillingClient.ProductType.INAPP
              )
              details = queried.firstOrNull()
              if (details != null) {
                productDetailsCache[trimmedId] = details
              }
            }

            if (details == null) {
              val map = Arguments.createMap().apply {
                putString("status", "unavailable")
                putString("productId", trimmedId)
              }
              promise.resolve(map)
              return@execute
            }

            val pdParamsBuilder = BillingFlowParams.ProductDetailsParams.newBuilder()
              .setProductDetails(details)

            var existingSubToken: String? = null
            if (details.productType == BillingClient.ProductType.SUBS) {
              val offer = pickBestSubOffer(details)
              if (offer == null) {
                promise.resolve(Arguments.createMap().apply {
                  putString("status", "unavailable")
                  putString("productId", trimmedId)
                })
                return@execute
              }
              pdParamsBuilder.setOfferToken(offer.offerToken)
              val activeSubs = querySubPurchasesSync(client).filter {
                it.purchaseState == Purchase.PurchaseState.PURCHASED
              }
              val oldPurchase = activeSubs.firstOrNull { !it.products.contains(trimmedId) }
              if (oldPurchase != null) {
                existingSubToken = oldPurchase.purchaseToken
              }
            }

            val flowBuilder = BillingFlowParams.newBuilder()
              .setProductDetailsParamsList(listOf(pdParamsBuilder.build()))

            if (!existingSubToken.isNullOrBlank()) {
              val updateParams = BillingFlowParams.SubscriptionUpdateParams.newBuilder()
                .setOldPurchaseToken(existingSubToken)
                .setSubscriptionReplacementMode(
                  BillingFlowParams.SubscriptionUpdateParams.ReplacementMode.WITH_TIME_PRORATION
                )
                .build()
              flowBuilder.setSubscriptionUpdateParams(updateParams)
            }

            val (prevPromise, prevProductId) = swapPendingPurchasePromise(promise, trimmedId)
            swappedIn = true
            prevPromise?.resolve(Arguments.createMap().apply {
              putString("status", "cancelled")
              putString("productId", prevProductId ?: trimmedId)
            })

            activity.runOnUiThread {
              if (invalidated || activity.isFinishing || activity.isDestroyed) {
                val (p, _) = takePendingPurchasePromise()
                p?.resolve(Arguments.createMap().apply {
                  putString("status", "error")
                  putString("productId", trimmedId)
                  putString("errorMessage", "Activity no longer available")
                })
                return@runOnUiThread
              }
              try {
                val launchResult = client.launchBillingFlow(activity, flowBuilder.build())
                if (launchResult.responseCode != BillingClient.BillingResponseCode.OK) {
                  val (p, _) = takePendingPurchasePromise()
                  p?.resolve(Arguments.createMap().apply {
                    putString("status", "error")
                    putString("productId", trimmedId)
                    putString("errorMessage", launchResult.debugMessage)
                  })
                }
              } catch (t: Throwable) {
                val (p, _) = takePendingPurchasePromise()
                p?.resolve(Arguments.createMap().apply {
                  putString("status", "error")
                  putString("productId", trimmedId)
                  putString("errorMessage", t.localizedMessage ?: "Failed to launch billing flow")
                })
              }
            }
          } catch (t: Throwable) {
            val target = if (swappedIn) takePendingPurchasePromise().first else promise
            target?.reject("PLAY_PURCHASE_ERROR", t.localizedMessage ?: "Purchase failed", t)
          }
        }
      } catch (_: RejectedExecutionException) {
        promise.resolve(Arguments.createMap().apply {
          putString("status", "unavailable")
          putString("productId", trimmedId)
        })
      }
    }
  }

  override fun onPurchasesUpdated(billingResult: BillingResult, purchases: MutableList<Purchase>?) {
    val (promise, rawFallbackId) = takePendingPurchasePromise()
    val fallbackProductId = rawFallbackId ?: ""

    if (billingResult.responseCode == BillingClient.BillingResponseCode.USER_CANCELED) {
      promise?.resolve(Arguments.createMap().apply {
        putString("status", "cancelled")
        putString("productId", fallbackProductId)
      })
      return
    }

    if (billingResult.responseCode != BillingClient.BillingResponseCode.OK || purchases.isNullOrEmpty()) {
      promise?.resolve(Arguments.createMap().apply {
        putString("status", "error")
        putString("productId", fallbackProductId)
        putString("errorMessage", billingResult.debugMessage)
      })
      return
    }

    val purchase = purchases.firstOrNull { it.products.contains(fallbackProductId) } ?: purchases.first()
    val pid = purchase.products.firstOrNull() ?: fallbackProductId

    if (invalidated) {
      try {
        promise?.resolve(Arguments.createMap().apply {
          putString("status", "cancelled")
          putString("productId", pid)
        })
      } catch (_: Throwable) {
      }
      return
    }

    val batchClient = getOrCreateClient()
    for (other in purchases) {
      if (other === purchase || other.purchaseState != Purchase.PurchaseState.PURCHASED) continue
      if (other.products.any { teaTipProductIds.contains(it) }) {
        val consumeParams = ConsumeParams.newBuilder()
          .setPurchaseToken(other.purchaseToken)
          .build()
        batchClient.consumeAsync(consumeParams) { _, _ -> }
      } else if (!other.isAcknowledged) {
        val ackParams = AcknowledgePurchaseParams.newBuilder()
          .setPurchaseToken(other.purchaseToken)
          .build()
        batchClient.acknowledgePurchase(ackParams) { }
      }
    }

    if (purchase.purchaseState == Purchase.PurchaseState.PENDING) {
      promise?.resolve(Arguments.createMap().apply {
        putString("status", "pending")
        putString("productId", pid)
      })
      return
    }

    if (purchase.purchaseState != Purchase.PurchaseState.PURCHASED) {
      promise?.resolve(Arguments.createMap().apply {
        putString("status", "unverified")
        putString("productId", pid)
      })
      return
    }

    val client = batchClient
    if (teaTipProductIds.contains(pid)) {
      val consumeParams = ConsumeParams.newBuilder()
        .setPurchaseToken(purchase.purchaseToken)
        .build()
      client.consumeAsync(consumeParams) { consumeResult, _ ->
        if (consumeResult.responseCode == BillingClient.BillingResponseCode.OK) {
          promise?.resolve(Arguments.createMap().apply {
            putString("status", "purchased")
            putString("productId", pid)
            putString("transactionId", purchase.orderId ?: purchase.purchaseToken)
            putNull("expirationDateMs")
          })
        } else {
          promise?.resolve(Arguments.createMap().apply {
            putString("status", "error")
            putString("productId", pid)
            putString("errorMessage", consumeResult.debugMessage)
          })
        }
      }
      return
    }

    val finishSubSuccess = {
      promise?.resolve(Arguments.createMap().apply {
        putString("status", "purchased")
        putString("productId", pid)
        putString("transactionId", purchase.orderId ?: purchase.purchaseToken)
        putNull("expirationDateMs")
      })
    }

    if (!purchase.isAcknowledged) {
      val ackParams = AcknowledgePurchaseParams.newBuilder()
        .setPurchaseToken(purchase.purchaseToken)
        .build()
      client.acknowledgePurchase(ackParams) { ackResult ->
        if (ackResult.responseCode == BillingClient.BillingResponseCode.OK) {
          finishSubSuccess()
        } else {
          promise?.resolve(Arguments.createMap().apply {
            putString("status", "error")
            putString("productId", pid)
            putString("errorMessage", ackResult.debugMessage)
          })
        }
      }
    } else {
      finishSubSuccess()
    }
  }

  private fun buildEntitlementsSummary(client: BillingClient): com.facebook.react.bridge.WritableMap {
    val (subsOk, rawSubs) = queryPurchasesStrict(client, BillingClient.ProductType.SUBS)
    if (!subsOk) {
      throw IllegalStateException("Google Play subscription query failed or timed out")
    }
    val activeSubs = rawSubs.filter {
      it.purchaseState == Purchase.PurchaseState.PURCHASED
    }
    val activeIds = mutableListOf<String>()
    for (p in activeSubs) {
      if (!p.isAcknowledged) {
        val ackParams = AcknowledgePurchaseParams.newBuilder()
          .setPurchaseToken(p.purchaseToken)
          .build()
        client.acknowledgePurchase(ackParams) { }
      }
      activeIds.addAll(p.products)
    }

    // Consume any interrupted tea-tip consumables so future tip purchases never stall on ITEM_ALREADY_OWNED
    val inAppPurchases = queryInAppPurchasesSync(client).filter {
      it.purchaseState == Purchase.PurchaseState.PURCHASED
    }
    for (p in inAppPurchases) {
      if (p.products.any { teaTipProductIds.contains(it) }) {
        val consumeParams = ConsumeParams.newBuilder()
          .setPurchaseToken(p.purchaseToken)
          .build()
        client.consumeAsync(consumeParams) { _, _ -> }
      }
    }

    val uniqueIds = activeIds.distinct()
    val hasPro = uniqueIds.any { proProductIds.contains(it) }
    val hasLite = uniqueIds.any { liteProductIds.contains(it) }
    val tier = when {
      hasPro -> "pro"
      hasLite -> "lite"
      else -> "free"
    }

    val idsArray = Arguments.createArray()
    uniqueIds.forEach { idsArray.pushString(it) }

    return Arguments.createMap().apply {
      putString("tier", tier)
      putBoolean("isLite", hasPro || hasLite)
      putBoolean("isPro", hasPro)
      putArray("activeProductIds", idsArray)
      putNull("expiresAtMs")
    }
  }

  @ReactMethod
  fun getCurrentEntitlements(promise: Promise) {
    val (enabled, _) = resolveBillingChannel()
    if (!enabled) {
      promise.resolve(Arguments.createMap().apply {
        putString("tier", "free")
        putBoolean("isLite", false)
        putBoolean("isPro", false)
        putArray("activeProductIds", Arguments.createArray())
        putNull("expiresAtMs")
      })
      return
    }

    ensureConnected { ready ->
      if (!ready || invalidated) {
        promise.reject("PLAY_BILLING_UNAVAILABLE", "Google Play Billing service not ready")
        return@ensureConnected
      }
      if (billingExecutor.isShutdown) {
        promise.reject("PLAY_BILLING_UNAVAILABLE", "Google Play Billing service not ready")
        return@ensureConnected
      }
      try {
        billingExecutor.execute {
          if (invalidated) {
            promise.reject("PLAY_BILLING_UNAVAILABLE", "Google Play Billing service not ready")
            return@execute
          }
          try {
            val summary = buildEntitlementsSummary(getOrCreateClient())
            promise.resolve(summary)
          } catch (t: Throwable) {
            promise.reject("PLAY_ENTITLEMENTS_ERROR", t.localizedMessage ?: "Failed to read purchases", t)
          }
        }
      } catch (_: RejectedExecutionException) {
        promise.reject("PLAY_BILLING_UNAVAILABLE", "Google Play Billing service not ready")
      }
    }
  }

  @ReactMethod
  fun restorePurchases(promise: Promise) {
    getCurrentEntitlements(promise)
  }

  override fun invalidate() {
    invalidated = true
    val (pending, pendingPid) = takePendingPurchasePromise()
    try {
      pending?.resolve(Arguments.createMap().apply {
        putString("status", "cancelled")
        putString("productId", pendingPid ?: "")
      })
    } catch (_: Throwable) {
    }
    try {
      billingExecutor.shutdownNow()
    } catch (_: Throwable) {
    }
    synchronized(billingLock) {
      try {
        billingClient?.endConnection()
      } catch (_: Throwable) {
      }
      billingClient = null
    }
    super.invalidate()
  }
}
