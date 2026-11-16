import ExpoModulesCore
import MapKit

/// Walking directions from Apple Maps (MapKit's MKDirections). Free, no API key,
/// and the same walking routes the iPhone Maps app uses.
public final class WalkingDirectionsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WalkingDirections")

    AsyncFunction("walkingRoute") { (fromLat: Double, fromLng: Double, toLat: Double, toLng: Double, promise: Promise) in
      let request = MKDirections.Request()
      request.source = MKMapItem(placemark: MKPlacemark(coordinate: CLLocationCoordinate2D(latitude: fromLat, longitude: fromLng)))
      request.destination = MKMapItem(placemark: MKPlacemark(coordinate: CLLocationCoordinate2D(latitude: toLat, longitude: toLng)))
      request.transportType = .walking
      request.requestsAlternateRoutes = false

      MKDirections(request: request).calculate { response, error in
        guard let route = response?.routes.first else {
          promise.reject("E_NO_ROUTE", error?.localizedDescription ?? "Apple Maps found no walking route.")
          return
        }

        let path = Self.coordinates(of: route.polyline).map { [$0.latitude, $0.longitude] }
        let steps: [[String: Any]] = route.steps.compactMap { step in
          guard !step.instructions.isEmpty, let start = Self.coordinates(of: step.polyline).first else { return nil }
          return [
            "instruction": step.instructions,
            "distance": step.distance,
            "latitude": start.latitude,
            "longitude": start.longitude,
          ]
        }

        promise.resolve([
          "coordinates": path,
          "distance": route.distance,
          "expectedTravelTime": route.expectedTravelTime,
          "steps": steps,
        ])
      }
    }
  }

  private static func coordinates(of polyline: MKPolyline) -> [CLLocationCoordinate2D] {
    let count = polyline.pointCount
    guard count > 0 else { return [] }
    var coords = [CLLocationCoordinate2D](repeating: kCLLocationCoordinate2DInvalid, count: count)
    polyline.getCoordinates(&coords, range: NSRange(location: 0, length: count))
    return coords
  }
}
