import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  Vibration, 
  Alert 
} from 'react-native';
import { Accelerometer } from 'expo-sensors';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import * as Contacts from 'expo-contacts';

export default function App() {
  const [alerted, setAlerted] = useState(false);
  const [location, setLocation] = useState(null);
  const [contacts, setContacts] = useState([]); // Simulated stored contacts
  const [subscription, setSubscription] = useState(null);

  // Constants
  const SHAKE_THRESHOLD = 7;
  const EMERGENCY_NUMBERS = ['1234567890']; // Should come from AsyncStorage

  useEffect(() => {
    (async () => {
      // Request Permissions
      let { status: locStatus } = await Location.requestForegroundPermissionsAsync();
      if (locStatus !== 'granted') {
        Alert.alert('Permission to access location was denied');
      } else {
        let loc = await Location.getCurrentPositionAsync({});
        setLocation(loc);
      }

      let { status: contactStatus } = await Contacts.requestPermissionsAsync();
      if (contactStatus !== 'granted') {
        Alert.alert('Permission to access contacts was denied');
      }
    })();

    // Subscribe to Accelerometer for Shake Detection
    _subscribe();
    return () => _unsubscribe();
  }, []);

  const _subscribe = () => {
    Accelerometer.setUpdateInterval(400); // 400ms update interval
    setSubscription(
      Accelerometer.addListener(accelerometerData => {
        const { x, y, z } = accelerometerData;
        const acceleration = Math.sqrt(x * x + y * y + z * z);
        
        if (acceleration >= SHAKE_THRESHOLD) {
          handleEmergencyAlert();
        }
      })
    );
  };

  const _unsubscribe = () => {
    subscription && subscription.remove();
    setSubscription(null);
  };

  const handleEmergencyAlert = async () => {
    // Vibrate
    Vibration.vibrate(1000);

    // Get latest location
    let currentLoc = location;
    if (!currentLoc) {
      currentLoc = await Location.getCurrentPositionAsync({});
      setLocation(currentLoc);
    }

    const { latitude, longitude } = currentLoc.coords;
    const mapLink = `http://maps.google.com/?q=${latitude},${longitude}`;
    const message = alerted 
        ? `I am safe, track me here:\n${mapLink}` 
        : `Help Me! SOS \nTrack me here:\n${mapLink}`;

    const isAvailable = await SMS.isAvailableAsync();
    if (isAvailable && EMERGENCY_NUMBERS.length > 0) {
      try {
        const { result } = await SMS.sendSMSAsync(EMERGENCY_NUMBERS, message);
        if (result === 'sent') {
          Alert.alert('Alert Sent Successfully!');
          setAlerted(!alerted);
        }
      } catch (error) {
        Alert.alert('Failed to send SMS');
      }
    } else {
      Alert.alert('No Contacts or SMS unavailable!');
    }
  };

  const toggleSOS = () => {
    handleEmergencyAlert();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>GoSecure</Text>
        <Text style={styles.subtitle}>Your Safety, Our Priority</Text>
      </View>

      <View style={styles.mainContent}>
        <TouchableOpacity 
          style={[styles.sosButton, alerted ? styles.sosActive : styles.sosInactive]}
          onPress={toggleSOS}
        >
          <Text style={styles.sosText}>
            {alerted ? 'STOP' : 'SOS'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.statusText}>
          {alerted ? 'Emergency Alert Active!' : 'Tap or shake phone for SOS'}
        </Text>
      </View>
      
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem}>
          <Text style={styles.navText}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Text style={styles.navText}>Contacts</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A2E',
  },
  subtitle: {
    fontSize: 14,
    color: '#616161',
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sosButton: {
    width: 200,
    height: 200,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    marginBottom: 20,
  },
  sosInactive: {
    backgroundColor: '#E53935', // Primary Red
  },
  sosActive: {
    backgroundColor: '#FF9800', // Orange warning
  },
  sosText: {
    color: '#FFF',
    fontSize: 42,
    fontWeight: 'bold',
  },
  statusText: {
    fontSize: 16,
    color: '#616161',
  },
  bottomNav: {
    flexDirection: 'row',
    height: 60,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    fontSize: 14,
    color: '#1A1A2E',
    fontWeight: '600',
  },
});