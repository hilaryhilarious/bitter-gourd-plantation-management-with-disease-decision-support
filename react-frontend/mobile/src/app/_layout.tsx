import {Stack} from 'expo-router';
import {useFonts} from 'expo-font';
import {StatusBar} from 'expo-status-bar';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {SessionProvider,useSession} from '../gourdian/session';
import {PlantationProvider} from '../gourdian/plantations';
import {AnalysisLanguageProvider} from '../gourdian/analysisLanguage';
import {Busy,C,ErrorNote} from '../gourdian/ui';
function WithPlantations(){const {session}=useSession();return <PlantationProvider key={String(session?.user.id||'guest')}><Routes/></PlantationProvider>;}
function Routes(){const {session,loading}=useSession();if(loading)return <Busy text="Checking your session…"/>;return <><StatusBar style={session?'light':'dark'}/><Stack screenOptions={{headerStyle:{backgroundColor:C.deep},headerTintColor:'white',headerTitleStyle:{fontSize:17},contentStyle:{backgroundColor:C.bg},headerShadowVisible:false}}>
 <Stack.Screen name="index" options={{headerShown:false}}/>
 <Stack.Protected guard={!session}><Stack.Screen name="login" options={{headerShown:false}}/><Stack.Screen name="register" options={{title:'Create caretaker account'}}/></Stack.Protected>
 <Stack.Protected guard={!!session}><Stack.Screen name="(tabs)" options={{headerShown:false}}/><Stack.Screen name="record" options={{title:'Record details'}}/><Stack.Screen name="record-form" options={{title:'Field record'}}/><Stack.Screen name="advisor" options={{title:'Maintenance advisor'}}/><Stack.Screen name="plantation-form" options={{title:'Plantation details'}}/></Stack.Protected>
 </Stack></>;}
export default function Layout(){const [loaded,error]=useFonts({GourDianIcons:require('../../assets/gourdian/flaticon.ttf')});if(error)return <ErrorNote text="The icon font could not be loaded. Restart Expo with --clear."/>;if(!loaded)return <Busy text="Opening GourDian…"/>;return <SafeAreaProvider><SessionProvider><AnalysisLanguageProvider><WithPlantations/></AnalysisLanguageProvider></SessionProvider></SafeAreaProvider>;}
