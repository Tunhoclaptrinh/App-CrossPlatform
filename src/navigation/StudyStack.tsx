import EditProfileScreen from '@/screens/Study/EditProfile/EditProfileScreen';
import GradeListScreen from '@/screens/Study/GradeList/GradeListScreen';
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CourseDetailScreen } from '@/screens/Study/CourseDetail';
import { SessionDetailScreen } from '@/screens/Study/SessionDetail';
import { AssignmentDetailScreen } from '@/screens/Study/AssignmentDetail';
import { GradeDetailScreen } from '@/screens/Study/GradeDetail';
import { StudyEditorScreen } from '@/screens/Study/Editor';
import { StudyDataToolsScreen } from '@/screens/Study/DataTools';
import { useThemeMode } from '@/hooks';
import { Routes } from './routes';
// A fresh navigator instance per tab retains that tab's independent back stack.
export function createStudyStack(
  name: string,
  screen: React.ComponentType<any>,
) {
  const Stack = createNativeStackNavigator();
  function StudyStack() {
    const { theme } = useThemeMode();
    return (
      <Stack.Navigator
        initialRouteName={name}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        <Stack.Screen name={name} component={screen} />
        <Stack.Screen
          name={Routes.COURSE_DETAIL}
          component={CourseDetailScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name={Routes.SESSION_DETAIL}
          component={SessionDetailScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name={Routes.ASSIGNMENT_DETAIL}
          component={AssignmentDetailScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name={Routes.GRADE_DETAIL}
          component={GradeDetailScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name={Routes.EDITOR}
          component={StudyEditorScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name={Routes.EDIT_PROFILE}
          component={EditProfileScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name={Routes.GRADE_LIST}
          component={GradeListScreen as React.ComponentType<any>}
        />
        <Stack.Screen
          name={Routes.ASSIGNMENT_FORM}
          component={StudyEditorScreen as React.ComponentType<any>}
          initialParams={{ kind: 'assignment' }}
        />
        <Stack.Screen
          name={Routes.DATA_TOOLS}
          component={StudyDataToolsScreen as React.ComponentType<any>}
        />
      </Stack.Navigator>
    );
  }
  return StudyStack;
}
