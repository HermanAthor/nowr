import { useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';
import type { Coordinates } from '@/types';

export type LocationPermissionStatus = 'undetermined' | 'granted' | 'denied';

interface UseLocationReturn {
  // Current location
  location: Coordinates | null;
  
  // Permission state
  permissionStatus: LocationPermissionStatus;
  
  // Loading states
  isLoading: boolean;
  isRequestingPermission: boolean;
  
  // Error
  error: string | null;
  
  // Actions
  requestPermission: () => Promise<boolean>;
  refreshLocation: () => Promise<Coordinates | null>;
  startWatching: () => void;
  stopWatching: () => void;
}

export function useLocation(): UseLocationReturn {
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<LocationPermissionStatus>('undetermined');
  const [isLoading, setIsLoading] = useState(true);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [watchSubscription, setWatchSubscription] = useState<Location.LocationSubscription | null>(null);

  // Check current permission status on mount
  useEffect(() => {
    checkPermissionStatus();
  }, []);

  // Auto-cleanup subscription on unmount
  useEffect(() => {
    return () => {
      if (watchSubscription) {
        watchSubscription.remove();
      }
    };
  }, [watchSubscription]);

  const checkPermissionStatus = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      const mappedStatus = mapPermissionStatus(status);
      setPermissionStatus(mappedStatus);

      // If already granted, get current location
      if (mappedStatus === 'granted') {
        await refreshLocation();
      } else {
        setIsLoading(false);
      }
    } catch (err) {
      setError('Failed to check location permission');
      setIsLoading(false);
    }
  };

  const mapPermissionStatus = (status: Location.PermissionStatus): LocationPermissionStatus => {
    switch (status) {
      case Location.PermissionStatus.GRANTED:
        return 'granted';
      case Location.PermissionStatus.DENIED:
        return 'denied';
      default:
        return 'undetermined';
    }
  };

  const requestPermission = useCallback(async (): Promise<boolean> => {
    setIsRequestingPermission(true);
    setError(null);

    try {
      // Request foreground permission only (we don't need background)
      const { status } = await Location.requestForegroundPermissionsAsync();
      const mappedStatus = mapPermissionStatus(status);
      setPermissionStatus(mappedStatus);

      if (mappedStatus === 'granted') {
        // Get location after permission granted
        await refreshLocation();
        return true;
      } else {
        setError('Location permission is required to find nearby venues');
        return false;
      }
    } catch (err) {
      setError('Failed to request location permission');
      return false;
    } finally {
      setIsRequestingPermission(false);
    }
  }, []);

  const refreshLocation = useCallback(async (): Promise<Coordinates | null> => {
    setIsLoading(true);
    setError(null);

    try {
      // Use lower accuracy for privacy and battery
      const result = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords: Coordinates = {
        latitude: result.coords.latitude,
        longitude: result.coords.longitude,
      };

      setLocation(coords);
      return coords;
    } catch (err: any) {
      // Handle specific errors
      if (err.code === 'E_LOCATION_SETTINGS_UNSATISFIED') {
        setError('Please enable location services in your device settings');
      } else {
        setError('Unable to get your location. Please try again.');
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const startWatching = useCallback(() => {
    if (permissionStatus !== 'granted' || watchSubscription) return;

    Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        distanceInterval: 100, // Update every 100 meters
        timeInterval: 30000,   // Or every 30 seconds
      },
      (result) => {
        setLocation({
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
        });
      }
    ).then(setWatchSubscription);
  }, [permissionStatus, watchSubscription]);

  const stopWatching = useCallback(() => {
    if (watchSubscription) {
      watchSubscription.remove();
      setWatchSubscription(null);
    }
  }, [watchSubscription]);

  return {
    location,
    permissionStatus,
    isLoading,
    isRequestingPermission,
    error,
    requestPermission,
    refreshLocation,
    startWatching,
    stopWatching,
  };
}
