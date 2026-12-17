import Foundation
import AVFoundation
import HealthKit
import ImageIO
import Network
import UIKit
import Vision

@objc(GuowuHealthKit)
final class GuowuHealthKit: NSObject {
  private let store = HKHealthStore()

  @objc static func requiresMainQueueSetup() -> Bool {
    false
  }

  @objc(isAvailable:rejecter:)
  func isAvailable(
    _ resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    resolve(HKHealthStore.isHealthDataAvailable())
  }

  private func readTypes() -> Set<HKObjectType> {
    var set = Set<HKObjectType>()
    if let weight = HKObjectType.quantityType(forIdentifier: .bodyMass) { set.insert(weight) }
    if let bodyFat = HKObjectType.quantityType(forIdentifier: .bodyFatPercentage) { set.insert(bodyFat) }
    if let steps = HKObjectType.quantityType(forIdentifier: .stepCount) { set.insert(steps) }
    if let activeEnergy = HKObjectType.quantityType(forIdentifier: .activeEnergyBurned) { set.insert(activeEnergy) }
    if let rhr = HKObjectType.quantityType(forIdentifier: .restingHeartRate) { set.insert(rhr) }
    if let hrv = HKObjectType.quantityType(forIdentifier: .heartRateVariabilitySDNN) { set.insert(hrv) }
    if let sleep = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) { set.insert(sleep) }
    if let mindful = HKObjectType.categoryType(forIdentifier: .mindfulSession) { set.insert(mindful) }
    if let menstrual = HKObjectType.categoryType(forIdentifier: .menstrualFlow) { set.insert(menstrual) }
    return set
  }

  private func shareTypes() -> Set<HKSampleType> {
    var set = Set<HKSampleType>()
    if let mindful = HKObjectType.categoryType(forIdentifier: .mindfulSession) { set.insert(mindful) }
    if let weight = HKObjectType.quantityType(forIdentifier: .bodyMass) { set.insert(weight) }
    if let water = HKObjectType.quantityType(forIdentifier: .dietaryWater) { set.insert(water) }
    return set
  }

  @objc(requestAuthorization:rejecter:)
  func requestAuthorization(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard HKHealthStore.isHealthDataAvailable() else {
      resolve(false)
      return
    }
    store.requestAuthorization(toShare: shareTypes(), read: readTypes()) { success, _ in
      resolve(success)
    }
  }

  @objc(saveMindfulMinutes:endMs:resolver:rejecter:)
  func saveMindfulMinutes(
    _ startMs: Double,
    endMs: Double,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard HKHealthStore.isHealthDataAvailable(),
          let mindfulType = HKObjectType.categoryType(forIdentifier: .mindfulSession),
          startMs.isFinite, endMs.isFinite, startMs > 0, endMs > startMs,
          (endMs - startMs) <= 86_400_000 * 7 else {
      resolve(false)
      return
    }
    let start = Date(timeIntervalSince1970: startMs / 1000.0)
    let end = Date(timeIntervalSince1970: endMs / 1000.0)
    let sample = HKCategorySample(type: mindfulType, value: HKCategoryValue.notApplicable.rawValue, start: start, end: end)
    store.save(sample) { success, _ in
      resolve(success)
    }
  }

  @objc(saveWeightKg:timestampMs:resolver:rejecter:)
  func saveWeightKg(
    _ weightKg: Double,
    timestampMs: Double,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard HKHealthStore.isHealthDataAvailable(),
          let weightType = HKObjectType.quantityType(forIdentifier: .bodyMass),
          weightKg.isFinite, weightKg > 20, weightKg < 300 else {
      resolve(false)
      return
    }
    let date = (timestampMs.isFinite && timestampMs > 0) ? Date(timeIntervalSince1970: timestampMs / 1000.0) : Date()
    let qty = HKQuantity(unit: .gramUnit(with: .kilo), doubleValue: weightKg)
    let sample = HKQuantitySample(type: weightType, quantity: qty, start: date, end: date)
    store.save(sample) { success, _ in
      resolve(success)
    }
  }

  @objc(saveWaterMl:timestampMs:resolver:rejecter:)
  func saveWaterMl(
    _ waterMl: Double,
    timestampMs: Double,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard HKHealthStore.isHealthDataAvailable(),
          let waterType = HKObjectType.quantityType(forIdentifier: .dietaryWater),
          waterMl.isFinite, waterMl > 0, waterMl <= 5000 else {
      resolve(false)
      return
    }
    let date = (timestampMs.isFinite && timestampMs > 0) ? Date(timeIntervalSince1970: timestampMs / 1000.0) : Date()
    let qty = HKQuantity(unit: .literUnit(with: .milli), doubleValue: waterMl)
    let sample = HKQuantitySample(type: waterType, quantity: qty, start: date, end: date)
    store.save(sample) { success, _ in
      resolve(success)
    }
  }

  @objc(syncLatestMetrics:rejecter:)
  func syncLatestMetrics(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard HKHealthStore.isHealthDataAvailable() else {
      resolve([:])
      return
    }

    let group = DispatchGroup()
    let stateLock = NSLock()
    var latestWeightKg: Double?
    var bodyFatPct: Double?
    var todaySteps: Double?
    var activeCaloriesKcal: Double?
    var restingHeartRateBpm: Double?
    var hrvMs: Double?
    var mindfulMinutes7d: Double?
    var lastNightSleepHours: Double?
    var recentMenstrualFlowDetected = false
    var sleepByDate: [String: Double] = [:]

    // 1. Latest body mass (kg)
    if let weightType = HKObjectType.quantityType(forIdentifier: .bodyMass) {
      group.enter()
      let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
      let query = HKSampleQuery(sampleType: weightType, predicate: nil, limit: 1, sortDescriptors: [sort]) { _, samples, _ in
        if let sample = samples?.first as? HKQuantitySample {
          let val = (sample.quantity.doubleValue(for: .gramUnit(with: .kilo)) * 10).rounded() / 10
          stateLock.lock()
          latestWeightKg = val
          stateLock.unlock()
        }
        group.leave()
      }
      store.execute(query)
    }

    // 1b. Latest body fat percentage (%)
    if let fatType = HKObjectType.quantityType(forIdentifier: .bodyFatPercentage) {
      group.enter()
      let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
      let query = HKSampleQuery(sampleType: fatType, predicate: nil, limit: 1, sortDescriptors: [sort]) { _, samples, _ in
        if let sample = samples?.first as? HKQuantitySample {
          let val = (sample.quantity.doubleValue(for: .percent()) * 1000).rounded() / 10
          stateLock.lock()
          bodyFatPct = val
          stateLock.unlock()
        }
        group.leave()
      }
      store.execute(query)
    }

    // 2. Today steps
    if let stepType = HKObjectType.quantityType(forIdentifier: .stepCount) {
      group.enter()
      let now = Date()
      let startOfDay = Calendar.current.startOfDay(for: now)
      let predicate = HKQuery.predicateForSamples(withStart: startOfDay, end: now, options: .strictStartDate)
      let query = HKStatisticsQuery(quantityType: stepType, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, stats, _ in
        if let sum = stats?.sumQuantity() {
          let val = sum.doubleValue(for: .count()).rounded()
          stateLock.lock()
          todaySteps = val
          stateLock.unlock()
        }
        group.leave()
      }
      store.execute(query)
    }

    // 2b. Today active energy burned (kcal)
    if let energyType = HKObjectType.quantityType(forIdentifier: .activeEnergyBurned) {
      group.enter()
      let now = Date()
      let startOfDay = Calendar.current.startOfDay(for: now)
      let predicate = HKQuery.predicateForSamples(withStart: startOfDay, end: now, options: .strictStartDate)
      let query = HKStatisticsQuery(quantityType: energyType, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, stats, _ in
        if let sum = stats?.sumQuantity() {
          let val = sum.doubleValue(for: .kilocalorie()).rounded()
          stateLock.lock()
          activeCaloriesKcal = val
          stateLock.unlock()
        }
        group.leave()
      }
      store.execute(query)
    }

    // 2c. Latest resting heart rate (bpm, last 7d)
    if let rhrType = HKObjectType.quantityType(forIdentifier: .restingHeartRate) {
      group.enter()
      let now = Date()
      let start7d = Calendar.current.date(byAdding: .day, value: -7, to: now) ?? now.addingTimeInterval(-7 * 86400)
      let predicate = HKQuery.predicateForSamples(withStart: start7d, end: now, options: .strictStartDate)
      let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
      let query = HKSampleQuery(sampleType: rhrType, predicate: predicate, limit: 1, sortDescriptors: [sort]) { _, samples, _ in
        if let sample = samples?.first as? HKQuantitySample {
          let unit = HKUnit.count().unitDivided(by: .minute())
          let val = sample.quantity.doubleValue(for: unit).rounded()
          stateLock.lock()
          restingHeartRateBpm = val
          stateLock.unlock()
        }
        group.leave()
      }
      store.execute(query)
    }

    // 2d. Latest heart rate variability SDNN (ms, last 7d)
    if let hrvType = HKObjectType.quantityType(forIdentifier: .heartRateVariabilitySDNN) {
      group.enter()
      let now = Date()
      let start7d = Calendar.current.date(byAdding: .day, value: -7, to: now) ?? now.addingTimeInterval(-7 * 86400)
      let predicate = HKQuery.predicateForSamples(withStart: start7d, end: now, options: .strictStartDate)
      let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
      let query = HKSampleQuery(sampleType: hrvType, predicate: predicate, limit: 1, sortDescriptors: [sort]) { _, samples, _ in
        if let sample = samples?.first as? HKQuantitySample {
          let val = sample.quantity.doubleValue(for: .secondUnit(with: .milli)).rounded()
          stateLock.lock()
          hrvMs = val
          stateLock.unlock()
        }
        group.leave()
      }
      store.execute(query)
    }

    // 2e. Mindful minutes over last 7 days
    if let mindfulType = HKObjectType.categoryType(forIdentifier: .mindfulSession) {
      group.enter()
      let now = Date()
      let start7d = Calendar.current.date(byAdding: .day, value: -7, to: now) ?? now.addingTimeInterval(-7 * 86400)
      let predicate = HKQuery.predicateForSamples(withStart: start7d, end: now, options: .strictStartDate)
      let query = HKSampleQuery(sampleType: mindfulType, predicate: predicate, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { _, samples, _ in
        var totalSecs: Double = 0
        for case let sample as HKCategorySample in samples ?? [] {
          totalSecs += max(0, sample.endDate.timeIntervalSince(sample.startDate))
        }
        let val = (totalSecs / 60.0).rounded()
        stateLock.lock()
        mindfulMinutes7d = val
        stateLock.unlock()
        group.leave()
      }
      store.execute(query)
    }

    // 3. Last 14 days sleep analysis grouped by wake-up local date
    if let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) {
      group.enter()
      let now = Date()
      let start14d = Calendar.current.date(byAdding: .day, value: -14, to: now) ?? now.addingTimeInterval(-14 * 86400)
      let predicate = HKQuery.predicateForSamples(withStart: start14d, end: now, options: .strictStartDate)
      let query = HKSampleQuery(sampleType: sleepType, predicate: predicate, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { _, samples, _ in
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.dateFormat = "yyyy-MM-dd"
        var intervalsMap: [String: [(TimeInterval, TimeInterval)]] = [:]

        for case let sample as HKCategorySample in samples ?? [] {
          let isAsleep: Bool
          if #available(iOS 16.0, *) {
            isAsleep =
              sample.value == HKCategoryValueSleepAnalysis.asleepUnspecified.rawValue ||
              sample.value == HKCategoryValueSleepAnalysis.asleepCore.rawValue ||
              sample.value == HKCategoryValueSleepAnalysis.asleepDeep.rawValue ||
              sample.value == HKCategoryValueSleepAnalysis.asleepREM.rawValue
          } else {
            isAsleep = sample.value == HKCategoryValueSleepAnalysis.asleep.rawValue
          }
          if isAsleep {
            let s = sample.startDate.timeIntervalSince1970
            let e = sample.endDate.timeIntervalSince1970
            if s.isFinite && e.isFinite && e > s {
              let dayKey = formatter.string(from: sample.endDate)
              intervalsMap[dayKey, default: []].append((s, e))
            }
          }
        }

        let todayKey = formatter.string(from: now)
        var localSleepByDate: [String: Double] = [:]
        for (dayKey, rawIntervals) in intervalsMap {
          guard !rawIntervals.isEmpty else { continue }
          let sorted = rawIntervals.sorted { $0.0 < $1.0 }
          var mergedSecs = 0.0
          var curStart = sorted[0].0
          var curEnd = sorted[0].1
          for iv in sorted.dropFirst() {
            if iv.0 <= curEnd {
              if iv.1 > curEnd { curEnd = iv.1 }
            } else {
              mergedSecs += (curEnd - curStart)
              curStart = iv.0
              curEnd = iv.1
            }
          }
          mergedSecs += (curEnd - curStart)
          let hrs = min(24.0, ((mergedSecs / 3600.0) * 10).rounded() / 10)
          if hrs.isFinite && hrs >= 0 && hrs <= 24 {
            localSleepByDate[dayKey] = hrs
          }
        }
        var localLastNight: Double?
        if let todaySleep = localSleepByDate[todayKey] {
          localLastNight = todaySleep
        } else if let latestDay = localSleepByDate.keys.sorted().last {
          localLastNight = localSleepByDate[latestDay]
        }
        stateLock.lock()
        sleepByDate = localSleepByDate
        lastNightSleepHours = localLastNight
        stateLock.unlock()
        group.leave()
      }
      store.execute(query)
    }

    // 4. Local-only check for menstrual flow in last 5 days (never uploaded)
    if let menstrualType = HKObjectType.categoryType(forIdentifier: .menstrualFlow) {
      group.enter()
      let now = Date()
      let start5d = Calendar.current.date(byAdding: .day, value: -5, to: now) ?? now.addingTimeInterval(-5 * 86400)
      let predicate = HKQuery.predicateForSamples(withStart: start5d, end: now, options: .strictStartDate)
      let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
      let query = HKSampleQuery(sampleType: menstrualType, predicate: predicate, limit: 1, sortDescriptors: [sort]) { _, samples, _ in
        if let first = samples?.first as? HKCategorySample {
          let detected: Bool
          if #available(iOS 18.0, *) {
            detected = (first.value != HKCategoryValueVaginalBleeding.none.rawValue)
          } else {
            detected = (first.value != HKCategoryValueMenstrualFlow.none.rawValue)
          }
          stateLock.lock()
          recentMenstrualFlowDetected = detected
          stateLock.unlock()
        }
        group.leave()
      }
      store.execute(query)
    }

    group.notify(queue: .main) {
      stateLock.lock()
      var result: [String: Any] = [
        "sleepByDate": sleepByDate,
        "recentMenstrualFlowDetected": recentMenstrualFlowDetected,
      ]
      if let latestWeightKg, latestWeightKg.isFinite, latestWeightKg > 0 { result["latestWeightKg"] = latestWeightKg }
      if let bodyFatPct, bodyFatPct.isFinite, bodyFatPct >= 0, bodyFatPct <= 100 { result["bodyFatPct"] = bodyFatPct }
      if let todaySteps, todaySteps.isFinite, todaySteps >= 0 { result["todaySteps"] = todaySteps }
      if let activeCaloriesKcal, activeCaloriesKcal.isFinite, activeCaloriesKcal >= 0 { result["activeCaloriesKcal"] = activeCaloriesKcal }
      if let restingHeartRateBpm, restingHeartRateBpm.isFinite, restingHeartRateBpm > 0 { result["restingHeartRateBpm"] = restingHeartRateBpm }
      if let hrvMs, hrvMs.isFinite, hrvMs >= 0 { result["hrvMs"] = hrvMs }
      if let mindfulMinutes7d, mindfulMinutes7d.isFinite, mindfulMinutes7d >= 0 { result["mindfulMinutes7d"] = mindfulMinutes7d }
      if let lastNightSleepHours, lastNightSleepHours.isFinite, lastNightSleepHours >= 0, lastNightSleepHours <= 24 { result["lastNightSleepHours"] = lastNightSleepHours }
      stateLock.unlock()
      resolve(result)
    }
  }
}

@objc(GuowuMealVision)
final class GuowuMealVision: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool {
    false
  }

  @objc(analyzePhoto:resolver:rejecter:)
  func analyzePhoto(
    _ uriString: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.global(qos: .userInitiated).async {
      let trimmedUri = uriString.trimmingCharacters(in: .whitespacesAndNewlines)
      let resolvedUrl: URL? = {
        guard !trimmedUri.isEmpty else { return nil }
        if let parsed = URL(string: trimmedUri), parsed.isFileURL {
          return parsed
        }
        return URL(fileURLWithPath: trimmedUri)
      }()

      guard let fileUrl = resolvedUrl else {
        reject("E_IMAGE_LOAD", "Unable to decode meal photo at URI", nil)
        return
      }
      let cgImage: CGImage
      let cgOrientation: CGImagePropertyOrientation
      if let thumb = Self.loadDownsampledCGImage(at: fileUrl, maxPixelSize: 512) {
        cgImage = thumb
        cgOrientation = .up
      } else if let image = UIImage(contentsOfFile: fileUrl.path), let fallbackCg = image.cgImage {
        cgImage = fallbackCg
        cgOrientation = Self.cgImageOrientation(for: image.imageOrientation)
      } else {
        reject("E_IMAGE_LOAD", "Unable to decode meal photo at URI", nil)
        return
      }

      var labelList: [[String: Any]] = []
      if #available(iOS 13.0, *) {
        let request = VNClassifyImageRequest()
        let handler = VNImageRequestHandler(
          cgImage: cgImage,
          orientation: cgOrientation,
          options: [:]
        )
        do {
          try handler.perform([request])
          if let observations = request.results {
            for obs in observations where obs.confidence >= 0.08 {
              labelList.append([
                "identifier": obs.identifier,
                "confidence": Double(obs.confidence),
              ])
              if labelList.count >= 10 { break }
            }
          }
        } catch {
          // Continue with HSV plate color profile if Vision request cannot run
        }
      }

      let colorProfile = Self.computeColorProfile(cgImage: cgImage)
      resolve([
        "engine": "apple_vision",
        "labels": labelList,
        "colorProfile": colorProfile,
      ])
    }
  }

  @objc(scanFoodBarcodeAndLabel:resolver:rejecter:)
  func scanFoodBarcodeAndLabel(
    _ uriString: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.global(qos: .userInitiated).async {
      let trimmedUri = uriString.trimmingCharacters(in: .whitespacesAndNewlines)
      let resolvedUrl: URL? = {
        guard !trimmedUri.isEmpty else { return nil }
        if let parsed = URL(string: trimmedUri), parsed.isFileURL {
          return parsed
        }
        return URL(fileURLWithPath: trimmedUri)
      }()

      guard let fileUrl = resolvedUrl else {
        reject("E_IMAGE_LOAD", "Unable to decode food label photo", nil)
        return
      }
      let cgImage: CGImage
      let cgOrientation: CGImagePropertyOrientation
      if let thumb = Self.loadDownsampledCGImage(at: fileUrl, maxPixelSize: 1600) {
        cgImage = thumb
        cgOrientation = .up
      } else if let image = UIImage(contentsOfFile: fileUrl.path), let fallbackCg = image.cgImage {
        cgImage = fallbackCg
        cgOrientation = Self.cgImageOrientation(for: image.imageOrientation)
      } else {
        reject("E_IMAGE_LOAD", "Unable to decode food label photo", nil)
        return
      }

      var barcodes: [String] = []
      var qrPayloads: [String] = []
      var recognizedLines: [String] = []

      if #available(iOS 13.0, *) {
        let barcodeRequest = VNDetectBarcodesRequest()
        let textRequest = VNRecognizeTextRequest()
        textRequest.recognitionLevel = .accurate
        textRequest.usesLanguageCorrection = true
        textRequest.recognitionLanguages = ["zh-Hans", "zh-Hant", "en-US"]

        let handler = VNImageRequestHandler(
          cgImage: cgImage,
          orientation: cgOrientation,
          options: [:]
        )
        do {
          try handler.perform([barcodeRequest, textRequest])
          for obs in barcodeRequest.results ?? [] {
            guard let payload = obs.payloadStringValue?.trimmingCharacters(in: .whitespacesAndNewlines),
                  !payload.isEmpty else { continue }
            if obs.symbology == .qr {
              qrPayloads.append(payload)
            } else {
              barcodes.append(payload)
            }
          }
          for obs in textRequest.results ?? [] {
            if let top = obs.topCandidates(1).first?.string {
              recognizedLines.append(top)
            }
          }
        } catch {
          // Graceful partial output if Vision request encounters an issue
        }
      }

      resolve([
        "engine": "apple_vision",
        "barcodes": barcodes,
        "qrPayloads": qrPayloads,
        "recognizedText": recognizedLines.joined(separator: "\n"),
      ])
    }
  }

  @objc(getNetworkType:rejecter:)
  func getNetworkType(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let monitor = NWPathMonitor()
    let queue = DispatchQueue(label: "com.guowu.fasting.netcheck")
    let lock = NSLock()
    var resolved = false

    let finish: (String) -> Void = { value in
      lock.lock()
      defer { lock.unlock() }
      guard !resolved else { return }
      resolved = true
      monitor.cancel()
      resolve(value)
    }

    monitor.pathUpdateHandler = { path in
      if path.status != .satisfied {
        finish("none")
      } else if path.usesInterfaceType(.wifi) || path.usesInterfaceType(.wiredEthernet) {
        finish("wifi")
      } else if path.usesInterfaceType(.cellular) {
        finish("cellular")
      } else {
        finish("wifi")
      }
    }
    monitor.start(queue: queue)
    queue.asyncAfter(deadline: .now() + 1.5) {
      finish("wifi")
    }
  }

  private static func loadDownsampledCGImage(
    at fileUrl: URL,
    maxPixelSize: Int
  ) -> CGImage? {
    let safeMax = max(64, maxPixelSize)
    guard let source = CGImageSourceCreateWithURL(fileUrl as CFURL, nil) else {
      return nil
    }
    let options: [CFString: Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways: true,
      kCGImageSourceCreateThumbnailWithTransform: true,
      kCGImageSourceThumbnailMaxPixelSize: safeMax,
      kCGImageSourceShouldCacheImmediately: true,
    ]
    return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
  }

  private static func cgImageOrientation(for orientation: UIImage.Orientation) -> CGImagePropertyOrientation {
    switch orientation {
    case .up: return .up
    case .down: return .down
    case .left: return .left
    case .right: return .right
    case .upMirrored: return .upMirrored
    case .downMirrored: return .downMirrored
    case .leftMirrored: return .leftMirrored
    case .rightMirrored: return .rightMirrored
    @unknown default: return .up
    }
  }

  private static func computeColorProfile(cgImage: CGImage) -> [String: Double] {
    let size = 48
    let totalPixels = size * size
    var pixels = [UInt8](repeating: 0, count: totalPixels * 4)
    let colorSpace = CGColorSpaceCreateDeviceRGB()

    guard let ctx = CGContext(
      data: &pixels,
      width: size,
      height: size,
      bitsPerComponent: 8,
      bytesPerRow: size * 4,
      space: colorSpace,
      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else {
      return [
        "greenRatio": 0,
        "warmProteinRatio": 0,
        "goldenCarbRatio": 0,
        "brothLightRatio": 0,
        "avgBrightness": 0.5,
        "avgSaturation": 0.3,
      ]
    }

    ctx.interpolationQuality = .low
    ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: size, height: size))

    var greenCount = 0
    var warmProteinCount = 0
    var goldenCarbCount = 0
    var brothLightCount = 0
    var brightnessSum = 0.0
    var saturationSum = 0.0

    for i in 0..<totalPixels {
      let base = i * 4
      let r = Double(pixels[base]) / 255.0
      let g = Double(pixels[base + 1]) / 255.0
      let b = Double(pixels[base + 2]) / 255.0

      let maxC = max(r, max(g, b))
      let minC = min(r, min(g, b))
      let delta = maxC - minC

      let v = maxC
      let s = maxC > 0 ? delta / maxC : 0
      var h = 0.0
      if delta > 0.0001 {
        if maxC == r {
          h = 60.0 * (((g - b) / delta).truncatingRemainder(dividingBy: 6.0))
        } else if maxC == g {
          h = 60.0 * (((b - r) / delta) + 2.0)
        } else {
          h = 60.0 * (((r - g) / delta) + 4.0)
        }
        if h < 0 { h += 360.0 }
      }

      brightnessSum += v
      saturationSum += s

      if h >= 65.0 && h <= 165.0 && s >= 0.2 {
        greenCount += 1
      } else if ((h >= 0.0 && h <= 32.0) || h >= 335.0) && s >= 0.22 && v >= 0.18 && v <= 0.85 {
        warmProteinCount += 1
      } else if h > 32.0 && h < 65.0 && s >= 0.22 && v >= 0.35 {
        goldenCarbCount += 1
      } else if s < 0.2 && v >= 0.62 {
        brothLightCount += 1
      }
    }

    let denom = Double(max(1, totalPixels))
    return [
      "greenRatio": Double(greenCount) / denom,
      "warmProteinRatio": Double(warmProteinCount) / denom,
      "goldenCarbRatio": Double(goldenCarbCount) / denom,
      "brothLightRatio": Double(brothLightCount) / denom,
      "avgBrightness": brightnessSum / denom,
      "avgSaturation": saturationSum / denom,
    ]
  }
}

@objc(GuowuSoftSpeech)
final class GuowuSoftSpeech: NSObject, AVSpeechSynthesizerDelegate {
  private let synthesizer = AVSpeechSynthesizer()
  private var pendingResolve: RCTPromiseResolveBlock?
  private var activeUtterance: AVSpeechUtterance?

  override init() {
    super.init()
    synthesizer.delegate = self
    synthesizer.usesApplicationAudioSession = false
  }

  deinit {
    synthesizer.delegate = nil
    if let prev = pendingResolve {
      pendingResolve = nil
      prev(false)
    }
  }

  @objc static func requiresMainQueueSetup() -> Bool {
    true
  }

  @objc(speak:locale:volume:rateMultiplier:pitch:resolver:rejecter:)
  func speak(
    _ text: String,
    locale: String,
    volume: Double,
    rateMultiplier: Double,
    pitch: Double,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async { [weak self] in
      guard let self else {
        resolve(false)
        return
      }
      self.activeUtterance = nil
      if let prev = self.pendingResolve {
        self.pendingResolve = nil
        prev(false)
      }
      if self.synthesizer.isSpeaking {
        self.synthesizer.stopSpeaking(at: .immediate)
      }

      if text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
        resolve(false)
        return
      }

      let utterance = AVSpeechUtterance(string: text)
      if let voice = Self.selectBestVoice(for: locale) {
        utterance.voice = voice
      }
      let safeVolume = volume.isFinite ? volume : 0.8
      let safeRate = rateMultiplier.isFinite ? rateMultiplier : 0.9
      let safePitch = pitch.isFinite ? pitch : 1.0
      utterance.volume = Float(max(0.05, min(1.0, safeVolume)))
      utterance.rate = AVSpeechUtteranceDefaultSpeechRate * Float(max(0.5, min(1.2, safeRate)))
      utterance.pitchMultiplier = Float(max(0.75, min(1.25, safePitch)))
      utterance.preUtteranceDelay = 0.08

      self.activeUtterance = utterance
      self.pendingResolve = resolve
      self.synthesizer.speak(utterance)
    }
  }

  @objc(stop:rejecter:)
  func stop(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async { [weak self] in
      guard let self else {
        resolve(true)
        return
      }
      self.activeUtterance = nil
      if self.synthesizer.isSpeaking {
        self.synthesizer.stopSpeaking(at: .immediate)
      }
      if let prev = self.pendingResolve {
        self.pendingResolve = nil
        prev(false)
      }
      resolve(true)
    }
  }

  private func finishUtterance(_ utterance: AVSpeechUtterance, completed: Bool) {
    guard utterance === activeUtterance else { return }
    activeUtterance = nil
    if let resolve = pendingResolve {
      pendingResolve = nil
      resolve(completed)
    }
  }

  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
    DispatchQueue.main.async { [weak self] in
      self?.finishUtterance(utterance, completed: true)
    }
  }

  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
    DispatchQueue.main.async { [weak self] in
      self?.finishUtterance(utterance, completed: false)
    }
  }

  private static func selectBestVoice(for locale: String) -> AVSpeechSynthesisVoice? {
    let target = locale
      .trimmingCharacters(in: .whitespacesAndNewlines)
      .lowercased()
      .replacingOccurrences(of: "_", with: "-")
    guard !target.isEmpty else { return nil }
    let prefix = String(target.split(separator: "-").first ?? Substring(target))
    let voices = AVSpeechSynthesisVoice.speechVoices()
    let matching = voices.filter { v in
      let vLang = v.language.lowercased().replacingOccurrences(of: "_", with: "-")
      return vLang == target || vLang.hasPrefix("\(prefix)-") || vLang == prefix
    }
    let ranked = matching.sorted { a, b in
      func rank(_ v: AVSpeechSynthesisVoice) -> Int {
        let vLang = v.language.lowercased().replacingOccurrences(of: "_", with: "-")
        var score = vLang == target ? 200 : 50
        if #available(iOS 16.0, *), v.quality == .premium {
          score += 60
        } else if v.quality == .enhanced {
          score += 40
        }
        return score
      }
      return rank(a) > rank(b)
    }
    return ranked.first ?? AVSpeechSynthesisVoice(language: target)
  }
}
