import {Redirect} from 'expo-router';
import {useSession} from '../gourdian/session';
export default function Index(){const {session}=useSession();return <Redirect href={session?'/(tabs)/home':'/login'}/>;}
