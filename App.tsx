import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Activity = {
  id: string;
  name: 'Walking' | 'Running' | 'Cycling' | 'Yoga' | 'Workout';
  duration: number;
  date: string;
};

const STORAGE_KEY = '@fitlife_activities';
const ACTIVITY_NAMES: Activity['name'][] = ['Walking', 'Running', 'Cycling', 'Yoga', 'Workout'];

export default function App() {
  const [screen, setScreen] = useState<'add' | 'history'>('add');
  const [activityName, setActivityName] = useState<Activity['name'] | ''>('');
  const [duration, setDuration] = useState('');
  const [date, setDate] = useState('');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved) setActivities(JSON.parse(saved));
      })
      .catch(() => setError('Could not load saved activities.'));
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(activities)).catch(() => {
      setError('Could not save activities.');
    });
  }, [activities]);

  const totalDuration = useMemo(
    () => activities.reduce((sum, activity) => sum + activity.duration, 0),
    [activities]
  );

  const isValidDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const parsed = new Date(year, month - 1, day);
    return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
  };

  const saveActivity = async () => {
    const minutes = Number(duration);

    if (!activityName) {
      setError('Please select an activity name.');
      return;
    }
    if (!duration || !Number.isInteger(minutes) || minutes <= 0) {
      setError('Duration must be a positive whole number.');
      return;
    }
    if (!isValidDate(date)) {
      setError('Enter a valid date in YYYY-MM-DD format.');
      return;
    }

    const newActivity: Activity = {
      id: `${Date.now()}-${Math.random()}`,
      name: activityName,
      duration: minutes,
      date,
    };

    const updated = [newActivity, ...activities];
    setActivities(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setActivityName('');
    setDuration('');
    setDate('');
    setError('');
    setScreen('history');
  };

  return (
    <SafeAreaView style={styles.app}>
      <StatusBar style="dark" />
      <View style={styles.phone}>
        <View style={styles.header}>
          <Text style={styles.brand}>FitLife</Text>
          <Text style={styles.tagline}>Daily Fitness Tracker</Text>
        </View>

        {screen === 'add' ? (
          <ScrollView style={styles.screenScroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>Add Activity</Text>
            <Text style={styles.subtitle}>Record your fitness activity</Text>

            <Text style={styles.label}>Activity Name <Text style={styles.required}>*</Text></Text>
            <Pressable style={styles.select} onPress={() => setPickerOpen(true)}>
              <Text style={activityName ? styles.selectText : styles.placeholder}>
                {activityName || 'e.g. Walking, Running, Yoga'}
              </Text>
              <Text style={styles.chevron}>⌄</Text>
            </Pressable>

            <Text style={styles.label}>Duration (in minutes) <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              value={duration}
              onChangeText={setDuration}
              placeholder="e.g. 30"
              placeholderTextColor="#8FA8B8"
              keyboardType="number-pad"
            />

            <Text style={styles.label}>Date (YYYY-MM-DD) <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              value={date}
              onChangeText={setDate}
              placeholder="e.g. 2026-11-27"
              placeholderTextColor="#8FA8B8"
              autoCapitalize="none"
            />

            {!!error && <Text style={styles.error}>{error}</Text>}

            <Pressable
              style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
              onPress={saveActivity}
            >
              <Text style={styles.primaryButtonText}>Save Activity</Text>
            </Pressable>
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={styles.historyContent}>
            <Text style={styles.title}>Activity History</Text>
            <Text style={styles.subtitle}>Your recorded activities</Text>

            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>Total Exercise Duration</Text>
              <Text style={styles.totalValue}>{totalDuration} minutes</Text>
            </View>

            {activities.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No fitness activities recorded yet.</Text>
              </View>
            ) : (
              activities.map((activity) => (
                <View key={activity.id} style={styles.activityCard}>
                  <View>
                    <Text style={styles.activityName}>{activity.name}</Text>
                    <Text style={styles.activityDate}>{activity.date}</Text>
                  </View>
                  <Text style={styles.activityDuration}>{activity.duration} mins</Text>
                </View>
              ))
            )}

            {!!error && <Text style={styles.error}>{error}</Text>}
          </ScrollView>
        )}

        <View style={styles.bottomNav}>
          <Pressable
            style={[styles.navItem, screen === 'add' && styles.navItemActive]}
            onPress={() => { setError(''); setScreen('add'); }}
          >
            <Text style={[styles.navText, screen === 'add' && styles.navTextActive]}>Add Activity</Text>
          </Pressable>
          <Pressable
            style={[styles.navItem, screen === 'history' && styles.navItemActive]}
            onPress={() => { setError(''); setScreen('history'); }}
          >
            <Text style={[styles.navText, screen === 'history' && styles.navTextActive]}>Activity History</Text>
          </Pressable>
        </View>
      </View>

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPickerOpen(false)}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select Activity</Text>
            {ACTIVITY_NAMES.map((name) => (
              <Pressable
                key={name}
                style={styles.option}
                onPress={() => {
                  setActivityName(name);
                  setPickerOpen(false);
                }}
              >
                <Text style={styles.optionText}>{name}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: '#dfe3e7', alignItems: 'center', justifyContent: 'center' },
  phone: { width: '100%', maxWidth: 430, height: '100%', maxHeight: 780, backgroundColor: '#fff', overflow: 'hidden' },
  header: { height: 78, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  brand: { color: '#244b67', fontSize: 25, fontWeight: '800', letterSpacing: 0.2 },
  tagline: { color: '#86a0b3', fontSize: 11, marginTop: 2 },
  screenScroll: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 26, paddingTop: 18, paddingBottom: 24 },
  historyContent: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 18, paddingBottom: 24 },
  title: { color: '#30383e', fontSize: 23, fontWeight: '800' },
  subtitle: { color: '#7e96a7', fontSize: 12, marginTop: 2, marginBottom: 22 },
  label: { color: '#26343c', fontSize: 13, fontWeight: '700', marginTop: 12, marginBottom: 8 },
  required: { color: '#26343c' },
  select: { height: 49, borderWidth: 1, borderColor: '#d0dde6', borderRadius: 9, paddingHorizontal: 15, justifyContent: 'center' },
  selectText: { color: '#26343c', fontSize: 15 },
  placeholder: { color: '#8fa8b8', fontSize: 15 },
  chevron: { position: 'absolute', right: 14, color: '#7890a0', fontSize: 18 },
  input: { height: 49, borderWidth: 1, borderColor: '#d0dde6', borderRadius: 9, paddingHorizontal: 15, color: '#26343c', fontSize: 15 },
  error: { color: '#b23b3b', fontSize: 13, marginTop: 14, textAlign: 'center' },
  primaryButton: { height: 52, backgroundColor: '#2c6686', borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  buttonPressed: { opacity: 0.85 },
  primaryButtonText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  totalCard: { height: 91, borderWidth: 1, borderColor: '#edf1f4', borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginBottom: 16, marginTop: 1 },
  totalLabel: { color: '#557c98', fontSize: 13, fontWeight: '700' },
  totalValue: { color: '#244b67', fontSize: 21, fontWeight: '800', marginTop: 4 },
  activityCard: { minHeight: 58, borderBottomWidth: 1, borderBottomColor: '#e8edf1', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  activityName: { color: '#244b67', fontSize: 15, fontWeight: '800' },
  activityDate: { color: '#91a1ae', fontSize: 11, marginTop: 4 },
  activityDuration: { color: '#3f5870', fontSize: 13, fontWeight: '700' },
  emptyState: { borderTopWidth: 1, borderTopColor: '#edf1f4', paddingTop: 18, alignItems: 'center' },
  emptyText: { color: '#9aaebc', fontSize: 12 },
  bottomNav: { height: 63, borderTopWidth: 1, borderTopColor: '#edf1f4', flexDirection: 'row', backgroundColor: '#fff' },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  navItemActive: { borderBottomColor: '#2c6686' },
  navText: { color: '#90a6b7', fontSize: 13, fontWeight: '700' },
  navTextActive: { color: '#244b67' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(20,45,60,0.35)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: { width: '100%', maxWidth: 340, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 10, overflow: 'hidden' },
  modalTitle: { color: '#244b67', fontWeight: '800', fontSize: 17, textAlign: 'center', paddingVertical: 12 },
  option: { height: 44, justifyContent: 'center', paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: '#edf1f4' },
  optionText: { color: '#26343c', fontSize: 15 },
});
