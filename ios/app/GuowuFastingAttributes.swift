import Foundation
#if canImport(ActivityKit)
import ActivityKit

@available(iOS 16.2, *)
public struct GuowuFastingAttributes: ActivityAttributes {
  public struct ContentState: Codable, Hashable {
    public var mode: String
    public var startTimeMs: Double
    public var endTimeMs: Double
    public var targetHours: Double
    public var stageTitleZh: String
    public var stageTitleEn: String
    public var shichenZh: String
    public var shichenEn: String
    public var language: String
    public var nextLine: String?
    public var isPlaying: Bool?

    enum CodingKeys: String, CodingKey {
      case mode
      case startTimeMs
      case endTimeMs
      case targetHours
      case stageTitleZh
      case stageTitleEn
      case shichenZh
      case shichenEn
      case language
      case nextLine
      case isPlaying
    }

    public init(
      mode: String,
      startTimeMs: Double,
      endTimeMs: Double,
      targetHours: Double,
      stageTitleZh: String,
      stageTitleEn: String,
      shichenZh: String,
      shichenEn: String,
      language: String,
      nextLine: String? = nil,
      isPlaying: Bool? = nil
    ) {
      self.mode = mode
      self.startTimeMs = startTimeMs
      self.endTimeMs = endTimeMs
      self.targetHours = targetHours
      self.stageTitleZh = stageTitleZh
      self.stageTitleEn = stageTitleEn
      self.shichenZh = shichenZh
      self.shichenEn = shichenEn
      self.language = language
      self.nextLine = nextLine
      self.isPlaying = isPlaying
    }

    public init(from decoder: Decoder) throws {
      let c = try decoder.container(keyedBy: CodingKeys.self)
      self.mode = try c.decode(String.self, forKey: .mode)
      self.startTimeMs = try c.decode(Double.self, forKey: .startTimeMs)
      self.endTimeMs = try c.decode(Double.self, forKey: .endTimeMs)
      self.targetHours = try c.decode(Double.self, forKey: .targetHours)
      self.stageTitleZh = try c.decode(String.self, forKey: .stageTitleZh)
      self.stageTitleEn = try c.decode(String.self, forKey: .stageTitleEn)
      self.shichenZh = try c.decode(String.self, forKey: .shichenZh)
      self.shichenEn = try c.decode(String.self, forKey: .shichenEn)
      self.language = try c.decode(String.self, forKey: .language)
      self.nextLine = try c.decodeIfPresent(String.self, forKey: .nextLine)
      self.isPlaying = try c.decodeIfPresent(Bool.self, forKey: .isPlaying)
    }
  }

  public var sessionLabel: String

  public init(sessionLabel: String) {
    self.sessionLabel = sessionLabel
  }
}
#endif
