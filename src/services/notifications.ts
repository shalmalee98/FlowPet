import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { NOTIFICATION_TYPES, DEFAULT_CHECK_IN_TIMES } from '@/constants';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) return null;

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'FlowPet',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data;
  return token;
}

export async function savePushToken(userId: string, token: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  await getSupabase().from('profiles').update({ push_token: token }).eq('id', userId);
}

export async function scheduleDailyNotifications(
  morningTime = DEFAULT_CHECK_IN_TIMES.morning,
  eveningTime = DEFAULT_CHECK_IN_TIMES.evening,
  planTime = DEFAULT_CHECK_IN_TIMES.planTomorrow
): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const schedules = [
    {
      type: NOTIFICATION_TYPES.MORNING_MISSION,
      hour: parseInt(morningTime.split(':')[0]),
      minute: parseInt(morningTime.split(':')[1]),
      title: "Today's Mission",
      body: 'Your 3 goals are ready. Let\'s go.',
    },
    {
      type: NOTIFICATION_TYPES.CHECK_IN,
      hour: parseInt(eveningTime.split(':')[0]),
      minute: parseInt(eveningTime.split(':')[1]),
      title: 'Evening Check-in',
      body: 'How did today go?',
    },
    {
      type: NOTIFICATION_TYPES.PLAN_TOMORROW,
      hour: parseInt(planTime.split(':')[0]),
      minute: parseInt(planTime.split(':')[1]),
      title: 'Plan Tomorrow',
      body: 'What do you want tomorrow to look like?',
    },
  ];

  for (const schedule of schedules) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: schedule.title,
        body: schedule.body,
        data: { type: schedule.type },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: schedule.hour,
        minute: schedule.minute,
      },
    });
  }
}

export async function scheduleBodyDoubleCheckIn(
  goalTitle: string,
  minutesFromNow: number
): Promise<string> {
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Still working?',
      body: `Checking in on: ${goalTitle}`,
      data: { type: NOTIFICATION_TYPES.BODY_DOUBLE, goalTitle },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: minutesFromNow * 60,
    },
  });
  return id;
}

export function getNotificationRoute(data: Record<string, unknown>): string {
  switch (data.type) {
    case NOTIFICATION_TYPES.MORNING_MISSION:
      return '/(main)/today';
    case NOTIFICATION_TYPES.CHECK_IN:
      return '/(main)/checkin';
    case NOTIFICATION_TYPES.PLAN_TOMORROW:
      return '/(main)/plan';
    case NOTIFICATION_TYPES.BODY_DOUBLE:
      return '/(main)/today';
    default:
      return '/(main)/today';
  }
}
