import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type RootTabParamList = {
  Home: undefined;
  Meditation:
    | {
        launchMode?: string;
        durationMin?: number;
        autoStart?: boolean;
        launchToken?: number;
        shichenIndex?: number;
        hour?: number;
        recommendedSound?: string;
        scriptureId?: string;
        mokugyoTempo?: string;
      }
    | undefined;
  Listening: undefined;
  Cantongqi: undefined;
  Explore: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Main: NavigatorScreenParams<RootTabParamList> | undefined;
  Stats: undefined;
  History: undefined;
  Meals: undefined;
  Friends: undefined;
  FriendDetail: { userId: string; nickname: string };
  Leaderboard: undefined;
  Retention: undefined;
  TempleMapDetail: undefined;
  Fasting: undefined;
  QiZheng: undefined;
  CantongqiDetail: undefined;
  BedtimeListening: undefined;
};

export type AppNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<RootTabParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;
