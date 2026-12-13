declare module 'leaflet' {
  export type LatLngTuple = [number, number];
  export type LatLngExpression = LatLng | LatLngTuple | { lat: number; lng: number };
  export type LatLngBoundsExpression = LatLngBounds | LatLngTuple[];
  export type PointExpression = [number, number];

  export interface FitBoundsOptions {
    padding?: PointExpression;
    maxZoom?: number;
  }

  export interface MapOptions {
    center?: LatLngExpression;
    zoom?: number;
    scrollWheelZoom?: boolean;
    dragging?: boolean;
    zoomControl?: boolean;
    attributionControl?: boolean;
  }

  export interface TileLayerOptions {
    attribution?: string;
    opacity?: number;
    zIndex?: number;
  }

  export interface IconOptions {
    iconUrl: string;
    iconRetinaUrl?: string;
    shadowUrl?: string;
    iconSize?: PointExpression;
    iconAnchor?: PointExpression;
    popupAnchor?: PointExpression;
    shadowSize?: PointExpression;
  }

  export interface DivIconOptions {
    className?: string;
    html?: string;
    iconSize?: PointExpression;
    iconAnchor?: PointExpression;
    popupAnchor?: PointExpression;
  }

  export interface MarkerOptions {
    icon?: Icon | DivIcon;
  }

  export interface PathOptions {
    color?: string;
    weight?: number;
    opacity?: number;
  }

  export interface PolylineOptions extends PathOptions {}

  export interface PopupOptions {
    maxWidth?: number;
  }

  export interface LeafletMouseEvent {
    latlng: LatLng;
  }

  export interface LeafletEventHandlerFnMap {
    click?: (e: LeafletMouseEvent) => void;
    [event: string]: ((e: any) => void) | undefined;
  }

  export class LatLng {
    lat: number;
    lng: number;
    constructor(lat: number, lng: number);
  }

  export class LatLngBounds {
    constructor(corner1?: LatLngExpression, corner2?: LatLngExpression);
  }

  export class Icon {
    constructor(options: IconOptions);
  }

  export class DivIcon {
    constructor(options: DivIconOptions);
  }

  export class TileLayer {}

  export class Marker<P = any> {}

  export class Polyline<T = any, P = any> {}

  export class Popup {}

  export class Map {
    fitBounds(bounds: LatLngBoundsExpression, options?: FitBoundsOptions): this;
    flyTo(latlng: LatLngExpression, zoom?: number, options?: { duration?: number }): this;
  }

  export function latLng(lat: number, lng: number): LatLng;
  export function latLngBounds(latlngs: LatLngExpression[]): LatLngBounds;
  export function divIcon(options: DivIconOptions): DivIcon;

  const L: {
    Icon: typeof Icon;
    DivIcon: typeof DivIcon;
    LatLng: typeof LatLng;
    LatLngBounds: typeof LatLngBounds;
    latLng: typeof latLng;
    latLngBounds: typeof latLngBounds;
    divIcon: typeof divIcon;
  };
  export default L;
}
