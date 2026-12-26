import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatIndianPrice, formatRoomType } from '../../utils/formatters';
import { formatDistanceKm, haversineDistanceKm, roundCoord5 } from '../../utils/geo';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createPricePinIcon(label, isSelected = false) {
  const bg = isSelected ? '#A63A20' : '#DE5737';
  return L.divIcon({
    className: 'roomie-leaflet-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:100%;height:44px;"><div style="display:inline-flex;align-items:center;justify-content:center;background:${bg};color:#fff;font-family:'DM Sans',system-ui,sans-serif;font-weight:600;font-size:12px;line-height:1;padding:6px 9px;border-radius:9999px;border:2px solid #fff;box-shadow:0 4px 12px rgba(33,27,23,0.22);white-space:nowrap;">${escapeHtml(label)}</div></div>`,
    iconSize: [72, 44],
    iconAnchor: [36, 22],
    popupAnchor: [0, -20],
  });
}

function createWorkPinIcon(label = 'Work / College') {
  return L.divIcon({
    className: 'roomie-leaflet-work-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:100%;height:44px;"><div title="${escapeHtml(label)}" style="display:inline-flex;align-items:center;justify-content:center;background:#211B17;color:#fff;font-family:'DM Sans',system-ui,sans-serif;font-weight:600;font-size:12px;line-height:1;padding:6px 9px;border-radius:9999px;border:2px solid #fff;box-shadow:0 4px 12px rgba(33,27,23,0.22);white-space:nowrap;">${escapeHtml(label)}</div></div>`,
    iconSize: [110, 44],
    iconAnchor: [55, 22],
    popupAnchor: [0, -20],
  });
}

function createPickerPinIcon() {
  return L.divIcon({
    className: 'roomie-leaflet-picker-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:100%;height:44px;"><div style="width:22px;height:22px;border-radius:9999px;background:#DE5737;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.3);"></div></div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -18],
  });
}

/**
 * Reusable Leaflet map component for:
 * 1) Displaying listing pins + optional workplace/college pin + Haversine distance in popups
 * 2) Interactive location picker mode (click or drag pin to pick lat/lng)
 */
export default function LeafletMap({
  listings = [],
  workLocation = null,
  searchArea = null,
  selectedListingId = null,
  onSelectListing = null,
  pickerMode = false,
  pickedLocation = null,
  pickerRadiusKm = null,
  pickerFocus = null,
  onPickLocation = null,
  previewLocation = null,
  showExactPin = false,
  center = [12.9716, 77.5946],
  zoom = 12,
  heightClass = 'h-80',
  className = '',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const pickerMarkerRef = useRef(null);
  const pickerCircleRef = useRef(null);
  const onPickRef = useRef(onPickLocation);
  const onSelectRef = useRef(onSelectListing);

  onPickRef.current = onPickLocation;
  onSelectRef.current = onSelectListing;

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter =
      pickedLocation?.lat != null && pickedLocation?.lng != null
        ? [Number(pickedLocation.lat), Number(pickedLocation.lng)]
        : center;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    // Ensure tiles render properly after container transitions / responsive resizes
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize();
        }
      });
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      // Leaflet schedules a zoom-transition timeout that can fire after the map
      // is removed. Clear the flag so the pending callback exits safely.
      map._animatingZoom = false;
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      pickerMarkerRef.current = null;
      pickerCircleRef.current = null;
    };
  }, []);

  // Handle picker mode clicks
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode) return;

    const handleClick = (e) => {
      const lat = roundCoord5(e.latlng.lat);
      const lng = roundCoord5(e.latlng.lng);
      if (onPickRef.current) {
        onPickRef.current({ lat, lng });
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickerMode]);

  // Update picker pin & optional radius circle when pickedLocation/pickerRadiusKm changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode) return;

    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
      pickerMarkerRef.current = null;
    }
    if (pickerCircleRef.current) {
      pickerCircleRef.current.remove();
      pickerCircleRef.current = null;
    }

    if (pickedLocation?.lat != null && pickedLocation?.lng != null) {
      const lat = Number(pickedLocation.lat);
      const lng = Number(pickedLocation.lng);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        if (pickerRadiusKm != null && Number(pickerRadiusKm) > 0) {
          const circle = L.circle([lat, lng], {
            radius: Number(pickerRadiusKm) * 1000,
            color: '#DE5737',
            fillColor: '#DE5737',
            fillOpacity: 0.1,
            weight: 1.5,
            dashArray: '4 4',
          }).addTo(map);
          pickerCircleRef.current = circle;
        }

        const marker = L.marker([lat, lng], {
          icon: createPickerPinIcon(),
          draggable: true,
        }).addTo(map);

        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          if (onPickRef.current) {
            onPickRef.current({
              lat: roundCoord5(pos.lat),
              lng: roundCoord5(pos.lng),
            });
          }
        });

        pickerMarkerRef.current = marker;
        if (pickerCircleRef.current) {
          map.fitBounds(pickerCircleRef.current.getBounds(), { padding: [24, 24], maxZoom: 14 });
        } else {
          map.setView([lat, lng], map.getZoom(), { animate: true });
        }
      }
    }
  }, [pickerMode, pickedLocation?.lat, pickedLocation?.lng, pickerRadiusKm]);

  // Zoom/focus the picker after an explicit place choice (for example a search result).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode || !pickerFocus) return;
    const lat = Number(pickerFocus.lat);
    const lng = Number(pickerFocus.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const focusZoom = Number.isFinite(Number(pickerFocus.zoom))
      ? Number(pickerFocus.zoom)
      : 17;
    map.setView([lat, lng], focusZoom, { animate: true });
  }, [
    pickerMode,
    pickerFocus?.nonce,
    pickerFocus?.lat,
    pickerFocus?.lng,
    pickerFocus?.zoom,
  ]);

  // Update markers for listings & workLocation
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || pickerMode) return;

    group.clearLayers();
    const bounds = [];
    let searchCircleBounds = null;

    const hasPreview =
      previewLocation?.lat != null &&
      previewLocation?.lng != null &&
      !Number.isNaN(Number(previewLocation.lat)) &&
      !Number.isNaN(Number(previewLocation.lng));

    if (hasPreview) {
      const pLat = Number(previewLocation.lat);
      const pLng = Number(previewLocation.lng);
      const previewMarker = L.marker([pLat, pLng], {
        icon: createPickerPinIcon(),
        interactive: false,
      });
      previewMarker.addTo(group);
      bounds.push([pLat, pLng]);
    }

    const hasWork =
      workLocation?.lat != null &&
      workLocation?.lng != null &&
      !Number.isNaN(Number(workLocation.lat)) &&
      !Number.isNaN(Number(workLocation.lng));

    if (hasWork) {
      const wLat = Number(workLocation.lat);
      const wLng = Number(workLocation.lng);
      const wLabel = workLocation.label?.trim() || 'Work / College';
      const wMarker = L.marker([wLat, wLng], {
        icon: createWorkPinIcon(wLabel),
      });
      wMarker.bindPopup(
        `<div style="font-family:inherit;min-width:150px;">
          <div style="font-family:'DM Sans',system-ui,sans-serif;font-size:12px;font-weight:600;color:#6E6660;">Commute anchor</div>
          <div style="font-family:'Manrope','DM Sans',system-ui,sans-serif;font-size:14px;font-weight:600;color:#211B17;margin-top:2px;">${escapeHtml(wLabel)}</div>
        </div>`
      );
      wMarker.addTo(group);
      bounds.push([wLat, wLng]);
    }

    const hasSearchArea =
      searchArea?.lat != null &&
      searchArea?.lng != null &&
      !Number.isNaN(Number(searchArea.lat)) &&
      !Number.isNaN(Number(searchArea.lng));

    if (hasSearchArea) {
      const sLat = Number(searchArea.lat);
      const sLng = Number(searchArea.lng);
      const sLabel = searchArea.label?.trim() || 'Your search center';
      const sRadiusKm = Number(searchArea.radiusKm);
      if (Number.isFinite(sRadiusKm) && sRadiusKm > 0) {
        const radiusCircle = L.circle([sLat, sLng], {
          radius: sRadiusKm * 1000,
          color: '#DE5737',
          fillColor: '#DE5737',
          fillOpacity: 0.08,
          weight: 1.5,
          dashArray: '5 5',
        });
        radiusCircle.addTo(group);
        searchCircleBounds = radiusCircle.getBounds();
      }
      bounds.push([sLat, sLng]);
      const sMarker = L.marker([sLat, sLng], {
        icon: createWorkPinIcon(sLabel),
      });
      sMarker.bindPopup(
        `<div style="font-family:inherit;min-width:150px;">
          <div style="font-family:'DM Sans',system-ui,sans-serif;font-size:12px;font-weight:600;color:#A63A20;">Search area</div>
          <div style="font-family:'Manrope','DM Sans',system-ui,sans-serif;font-size:14px;font-weight:600;color:#211B17;margin-top:2px;">${escapeHtml(sLabel)}${Number.isFinite(sRadiusKm) && sRadiusKm > 0 ? ` (${escapeHtml(sRadiusKm)} km)` : ''}</div>
        </div>`
      );
      sMarker.addTo(group);
    }

    listings.forEach((listing) => {
      if (
        listing?.lat == null ||
        listing?.lng == null ||
        Number.isNaN(Number(listing.lat)) ||
        Number.isNaN(Number(listing.lng))
      ) {
        return;
      }

      const lat = Number(listing.lat);
      const lng = Number(listing.lng);
      const isSelected = selectedListingId && listing.id === selectedListingId;
      const priceText = listing.rentPerPerson
        ? formatIndianPrice(listing.rentPerPerson)
        : 'Room';

      const listingCommuteKm =
        listing.commuteDistanceKm != null && Number.isFinite(Number(listing.commuteDistanceKm))
          ? Number(listing.commuteDistanceKm)
          : null;
      const computedCommuteKm =
        listingCommuteKm == null && hasWork
          ? haversineDistanceKm(lat, lng, workLocation.lat, workLocation.lng)
          : null;
      const resolvedCommuteKm =
        listingCommuteKm != null
          ? listingCommuteKm
          : computedCommuteKm != null && Number.isFinite(Number(computedCommuteKm))
            ? Number(computedCommuteKm)
            : null;
      const searchDistKm =
        !hasWork && listing.distanceKm != null && Number.isFinite(Number(listing.distanceKm))
          ? Number(listing.distanceKm)
          : null;
      const distKm = resolvedCommuteKm != null ? resolvedCommuteKm : searchDistKm;
      const distLabel = distKm !== null ? formatDistanceKm(distKm) : '';
      const distAnchorName =
        resolvedCommuteKm != null
          ? workLocation?.label?.trim() || 'your commute location'
          : searchArea?.label?.trim() || 'your search area';

      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '195px';
      popupEl.style.fontFamily = 'inherit';
      popupEl.innerHTML = `
        <div style="font-family:'DM Sans',system-ui,sans-serif;font-size:12px;font-weight:600;color:#A63A20;">${escapeHtml(formatRoomType(listing.roomType) || 'Room')}</div>
        <div style="font-family:'Manrope','DM Sans',system-ui,sans-serif;font-size:14px;font-weight:600;color:#211B17;margin:2px 0 4px;line-height:1.3;">${escapeHtml(listing.title)}</div>
        <div style="font-family:'DM Sans',system-ui,sans-serif;font-size:14px;color:#6E6660;">${escapeHtml(listing.locality || '')}${listing.city ? `, ${escapeHtml(listing.city)}` : ''}</div>
        <div style="font-family:'Manrope','DM Sans',system-ui,sans-serif;font-size:14px;font-weight:700;color:#211B17;margin-top:6px;font-variant-numeric:tabular-nums;">${escapeHtml(priceText)}<span style="font-family:'DM Sans',system-ui,sans-serif;font-weight:500;font-size:12px;color:#6E6660;"> /mo</span></div>
        ${
          distLabel
            ? `<div style="font-family:'DM Sans',system-ui,sans-serif;font-size:14px;font-weight:500;color:#6E6660;margin-top:4px;">${escapeHtml(distLabel)} straight-line from ${escapeHtml(distAnchorName)}</div>`
            : ''
        }
        ${
          !listing.ownedByMe && !showExactPin
            ? `<div style="font-family:'DM Sans',system-ui,sans-serif;font-size:14px;color:#6E6660;margin-top:4px;">Approximate neighbourhood area</div>`
            : ''
        }
      `;

      if (onSelectRef.current) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'View room';
        btn.style.cssText =
          "margin-top:8px;width:100%;min-height:44px;display:inline-flex;align-items:center;justify-content:center;padding:8px 12px;border-radius:12px;border:none;background:#DE5737;color:#fff;font-family:'DM Sans',system-ui,sans-serif;font-weight:600;font-size:15px;cursor:pointer;";
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          onSelectRef.current(listing);
        });
        popupEl.appendChild(btn);
      }

      if (!listing.ownedByMe && !showExactPin) {
        // List and discovery maps only receive approximate coordinates; mark that area.
        const areaCircle = L.circle([lat, lng], {
          radius: 380,
          color: '#DE5737',
          fillColor: '#DE5737',
          fillOpacity: 0.16,
          weight: 1.5,
        });
        areaCircle.bindPopup(popupEl);
        areaCircle.addTo(group);

        const marker = L.marker([lat, lng], {
          icon: createPricePinIcon(priceText, isSelected),
          zIndexOffset: isSelected ? 500 : 0,
        });
        marker.bindPopup(popupEl);
        marker.addTo(group);
      } else {
        const marker = L.marker([lat, lng], {
          icon: createPricePinIcon(priceText, isSelected),
          zIndexOffset: isSelected ? 500 : 0,
        });
        marker.bindPopup(popupEl);
        marker.addTo(group);
      }
      bounds.push([lat, lng]);
    });

    const fitBounds = L.latLngBounds(bounds);
    if (searchCircleBounds) {
      fitBounds.extend(searchCircleBounds);
    }
    if (bounds.length === 1 && !searchCircleBounds) {
      map.setView(bounds[0], Math.max(zoom, 13), { animate: true });
    } else if (bounds.length > 1 || searchCircleBounds) {
      map.fitBounds(fitBounds, { padding: [36, 36], maxZoom: 14 });
    } else if (center) {
      map.setView(center, zoom);
    }

    const invalidateTimer = setTimeout(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    }, 100);

    return () => clearTimeout(invalidateTimer);
  }, [
    listings,
    workLocation?.lat,
    workLocation?.lng,
    workLocation?.label,
    searchArea?.lat,
    searchArea?.lng,
    searchArea?.radiusKm,
    searchArea?.label,
    previewLocation?.lat,
    previewLocation?.lng,
    showExactPin,
    selectedListingId,
    pickerMode,
    center?.[0],
    center?.[1],
    zoom,
  ]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-card border border-line bg-inset ${heightClass} ${className}`}
    >
      <div
        ref={containerRef}
        className="w-full h-full z-0"
        aria-label={
          pickerMode
            ? pickerRadiusKm != null
              ? 'Map for choosing your search center'
              : 'Map for placing your flat pin'
            : searchArea
              ? 'Map showing your search area and radius'
              : previewLocation
                ? 'Selected location preview map'
                : 'Map of rooms'
        }
      />
    </div>
  );
}
