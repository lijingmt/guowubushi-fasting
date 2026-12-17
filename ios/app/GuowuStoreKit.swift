import Foundation
import StoreKit
import UIKit

@objc(GuowuStoreKit)
final class GuowuStoreKit: NSObject {
  private let proProductIds: Set<String> = [
    "com.guowu.fasting.pro.monthly",
    "com.guowu.fasting.pro.yearly",
  ]
  private let liteProductIds: Set<String> = [
    "com.guowu.fasting.lite.monthly",
    "com.guowu.fasting.lite.yearly",
  ]
  private var updatesTask: Task<Void, Never>?

  override init() {
    super.init()
    updatesTask = Task.detached(priority: .background) {
      for await result in Transaction.updates {
        if case .verified(let transaction) = result {
          await transaction.finish()
        }
      }
    }
  }

  deinit {
    updatesTask?.cancel()
  }

  @objc static func requiresMainQueueSetup() -> Bool {
    false
  }

  @objc(isAvailable:rejecter:)
  func isAvailable(
    _ resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    resolve(true)
  }

  @objc(fetchProducts:resolver:rejecter:)
  func fetchProducts(
    _ productIds: [String],
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard !productIds.isEmpty else {
      resolve([])
      return
    }
    Task {
      do {
        let products = try await Product.products(for: productIds)
        let mapped: [[String: Any]] = products
          .sorted { $0.price < $1.price }
          .map { p in
            let typeStr: String
            switch p.type {
            case .autoRenewable:
              typeStr = "autoRenewable"
            case .consumable:
              typeStr = "consumable"
            default:
              typeStr = "other"
            }

            var hasFreeTrial = false
            var trialDays = 0
            if let intro = p.subscription?.introductoryOffer, intro.paymentMode == .freeTrial {
              hasFreeTrial = true
              let val = intro.period.value
              switch intro.period.unit {
              case .day:
                trialDays = val
              case .week:
                trialDays = val * 7
              case .month:
                trialDays = val * 30
              case .year:
                trialDays = val * 365
              @unknown default:
                trialDays = 7
              }
            }

            let rawPrice = NSDecimalNumber(decimal: p.price).doubleValue
            let safePrice = rawPrice.isFinite ? rawPrice : 0.0
            return [
              "id": p.id,
              "displayName": p.displayName,
              "description": p.description,
              "displayPrice": p.displayPrice,
              "price": safePrice,
              "type": typeStr,
              "hasFreeTrial": hasFreeTrial,
              "trialDays": trialDays,
            ]
          }
        resolve(mapped)
      } catch {
        reject("STOREKIT_FETCH_ERROR", error.localizedDescription, error)
      }
    }
  }

  @objc(purchase:resolver:rejecter:)
  func purchase(
    _ productId: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let trimmedId = productId.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmedId.isEmpty else {
      resolve(["status": "unavailable", "productId": productId])
      return
    }
    Task { @MainActor in
      do {
        let products = try await Product.products(for: [trimmedId])
        guard let product = products.first else {
          resolve(["status": "unavailable", "productId": trimmedId])
          return
        }

        let result = try await product.purchase()
        switch result {
        case .success(let verification):
          switch verification {
          case .verified(let transaction):
            await transaction.finish()
            let expVal: Any = transaction.expirationDate.flatMap { d -> Double? in
              let ms = d.timeIntervalSince1970 * 1000.0
              return ms.isFinite ? ms : nil
            } ?? NSNull()
            resolve([
              "status": "purchased",
              "productId": transaction.productID,
              "transactionId": String(transaction.id),
              "expirationDateMs": expVal,
            ])
          case .unverified:
            resolve(["status": "unverified", "productId": trimmedId])
          }
        case .userCancelled:
          resolve(["status": "cancelled", "productId": trimmedId])
        case .pending:
          resolve(["status": "pending", "productId": trimmedId])
        @unknown default:
          resolve(["status": "unknown", "productId": trimmedId])
        }
      } catch {
        reject("STOREKIT_PURCHASE_ERROR", error.localizedDescription, error)
      }
    }
  }

  private func scanEntitlements() async -> [String: Any] {
    var activeProductSet = Set<String>()
    var maxExpirationMs: Double?
    let now = Date()

    for await result in Transaction.currentEntitlements {
      guard case .verified(let transaction) = result else {
        continue
      }
      if transaction.revocationDate != nil {
        continue
      }
      if let exp = transaction.expirationDate, exp <= now {
        continue
      }
      activeProductSet.insert(transaction.productID)
      if let exp = transaction.expirationDate {
        let ms = exp.timeIntervalSince1970 * 1000.0
        if ms.isFinite && (maxExpirationMs.map { ms > $0 } ?? true) {
          maxExpirationMs = ms
        }
      }
    }

    let activeProductIds = Array(activeProductSet).sorted()

    let hasPro = activeProductIds.contains { proProductIds.contains($0) }
    let hasLite = activeProductIds.contains { liteProductIds.contains($0) }
    let tier = hasPro ? "pro" : (hasLite ? "lite" : "free")
    let expVal: Any = maxExpirationMs ?? NSNull()
    return [
      "tier": tier,
      "isLite": hasPro || hasLite,
      "isPro": hasPro,
      "activeProductIds": activeProductIds,
      "expiresAtMs": expVal,
    ]
  }

  private static func freeEntitlementFallback() -> [String: Any] {
    [
      "tier": "free",
      "isLite": false,
      "isPro": false,
      "activeProductIds": [],
      "expiresAtMs": NSNull(),
    ]
  }

  @objc(getCurrentEntitlements:rejecter:)
  func getCurrentEntitlements(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    Task { [weak self] in
      guard let self = self else {
        resolve(Self.freeEntitlementFallback())
        return
      }
      let summary = await self.scanEntitlements()
      resolve(summary)
    }
  }

  @objc(restorePurchases:rejecter:)
  func restorePurchases(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    Task { [weak self] in
      guard let self = self else {
        resolve(Self.freeEntitlementFallback())
        return
      }
      do {
        try await AppStore.sync()
        let summary = await self.scanEntitlements()
        resolve(summary)
      } catch {
        reject("STOREKIT_RESTORE_ERROR", error.localizedDescription, error)
      }
    }
  }

  @objc(requestReview:rejecter:)
  func requestReview(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async {
      if #available(iOS 14.0, *) {
        let scene = UIApplication.shared.connectedScenes
          .compactMap { $0 as? UIWindowScene }
          .first { $0.activationState == .foregroundActive }
          ?? UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        if let activeScene = scene {
          if #available(iOS 16.0, *) {
            Task { @MainActor in
              AppStore.requestReview(in: activeScene)
            }
          } else {
            SKStoreReviewController.requestReview(in: activeScene)
          }
          resolve(true)
          return
        }
      }
      resolve(false)
    }
  }
}
