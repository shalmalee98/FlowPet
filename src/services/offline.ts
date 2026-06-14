import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import { OfflineAction } from '@/types';
import { completeGoal, skipGoal } from './goals';

const OFFLINE_QUEUE_KEY = 'flowpet_offline_queue';

export async function isOnline(): Promise<boolean> {
  const state = await Network.getNetworkStateAsync();
  return state.isConnected ?? false;
}

export async function getOfflineQueue(): Promise<OfflineAction[]> {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  return raw ? JSON.parse(raw) : [];
}

async function saveQueue(queue: OfflineAction[]): Promise<void> {
  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
}

export async function queueOfflineAction(
  type: OfflineAction['type'],
  payload: Record<string, unknown>
): Promise<void> {
  const queue = await getOfflineQueue();
  queue.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    type,
    payload,
    created_at: new Date().toISOString(),
    retries: 0,
  });
  await saveQueue(queue);
}

export async function processOfflineQueue(): Promise<number> {
  const online = await isOnline();
  if (!online) return 0;

  const queue = await getOfflineQueue();
  if (queue.length === 0) return 0;

  let processed = 0;
  const remaining: OfflineAction[] = [];

  for (const action of queue) {
    try {
      switch (action.type) {
        case 'complete_goal':
          await completeGoal(action.payload.goalId as string);
          processed++;
          break;
        case 'skip_goal':
          await skipGoal(action.payload.goalId as string);
          processed++;
          break;
        default:
          remaining.push(action);
      }
    } catch {
      action.retries++;
      if (action.retries < 3) remaining.push(action);
    }
  }

  await saveQueue(remaining);
  return processed;
}

export async function cacheTodayData(data: Record<string, unknown>): Promise<void> {
  await AsyncStorage.setItem('flowpet_today_cache', JSON.stringify({
    ...data,
    cached_at: new Date().toISOString(),
  }));
}

export async function getCachedTodayData(): Promise<Record<string, unknown> | null> {
  const raw = await AsyncStorage.getItem('flowpet_today_cache');
  return raw ? JSON.parse(raw) : null;
}
